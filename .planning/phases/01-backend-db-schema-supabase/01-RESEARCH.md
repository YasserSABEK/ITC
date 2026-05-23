# Phase 1 Research: Database Schema & Triggers

**Completed:** 2026-05-23
**Status:** Complete

---

## Standard Stack

- **PostgreSQL 15+** (Supabase native)
- **Supabase Auth** (email/password with phone→email mapping)
- **pgcrypto** (built-in, for generating random UUIDs and encrypting metadata if needed)
- **PL/pgSQL** (for triggers and RPC functions)

---

## Architecture Patterns

### 1. User Authentication and Profile Sync (Supabase Auth → Public Profile)
To use Option A (Supabase Auth under the hood) without exposing admin permissions to client users, we must use a database trigger to keep `public.users` in sync with `auth.users`, and store the role in `app_metadata` to prevent user-tampering.

- **Sync Trigger**:
  An `AFTER INSERT ON auth.users` trigger will automatically create the corresponding profile in `public.users`.
  ```sql
  CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS trigger AS $$
  BEGIN
    INSERT INTO public.users (id, full_name, role, phone, is_active)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      COALESCE(NEW.raw_app_metadata->>'role', 'student'),
      COALESCE(NEW.phone, REPLACE(NEW.email, '@itc.local', '')),
      true
    );
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER;
  ```
- **Sync Trigger on Update**:
  An `AFTER UPDATE ON auth.users` trigger is required to sync phone/metadata updates and soft-delete states:
  ```sql
  CREATE OR REPLACE FUNCTION public.handle_update_user()
  RETURNS trigger AS $$
  BEGIN
    UPDATE public.users
    SET 
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', full_name),
      phone = COALESCE(NEW.phone, REPLACE(NEW.email, '@itc.local', ''), phone),
      role = COALESCE(NEW.raw_app_metadata->>'role', role),
      updated_at = now()
    WHERE id = NEW.id;
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql SECURITY DEFINER;
  ```

### 2. Role-Based Access Control via app_metadata in RLS
Accessing database profile tables inside RLS policies often creates **recursive dependency loops** (e.g. reading `public.users` to verify user's role while evaluating permission to read `public.users`).
To prevent this, we extract user roles directly from the JWT claims. We use `app_metadata` because client users **cannot modify it** (unlike `user_metadata` which can be updated via `supabase.auth.update()`).

- **RLS Helper Check**:
  ```sql
  CREATE OR REPLACE FUNCTION get_jwt_role()
  RETURNS text AS $$
    SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'student');
  $$ LANGUAGE sql SECURITY DEFINER STABLE;
  ```
- **RLS Policy Example**:
  ```sql
  CREATE POLICY "Secretary can view all students"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (
    get_jwt_role() = 'secretary' 
    OR get_jwt_role() = 'superadmin' 
    OR auth.uid() = id
  );
  ```

### 3. Subscription & Attendance Triggers (The 8-Session Burn-down)
- **Insert Trigger (`handle_attendance_insert`)**:
  - Target: `BEFORE INSERT ON public.attendance_logs`
  - Action: Finding the oldest active subscription (`sessions_remaining > 0` and `status = 'active'`), auto-populating `subscription_id` and `session_number`, decrementing sessions remaining, marking completed, and inserting a pending teacher payout when block is done.
- **Delete Trigger (`handle_attendance_delete`)**:
  - Target: `AFTER DELETE ON public.attendance_logs`
  - Action: Incrementing sessions remaining, resetting status to 'active', and deleting the corresponding pending payout. If the payout is already marked as 'paid', raising an exception to block the delete.

### 4. Timezone Handling (Algerian CET)
Supabase servers use UTC by default. Algeria is CET (Africa/Algiers, UTC+1) with no daylight savings time.
- All datetime columns use `TIMESTAMPTZ` to preserve absolute time.
- Queries calculating "today's revenue" or "today's timetable" must cast dates using the timezone explicitly:
  ```sql
  WHERE created_at >= (CURRENT_DATE AT TIME ZONE 'Africa/Algiers')
    AND created_at < ((CURRENT_DATE + 1) AT TIME ZONE 'Africa/Algiers')
  ```
- Attendance date uses `DATE` type and defaults to:
  ```sql
  (CURRENT_DATE AT TIME ZONE 'Africa/Algiers')
  ```

### 5. Double Booking Prevention
Predefined 1.5-hour classes happen in specific rooms.
- Constraint: `UNIQUE(room_id, day_of_week, start_time)` prevents overlapping assignments for the same room.

---

## Don't Hand-Roll

- **Don't Hand-Roll PIN Hashing**: Supabase Auth uses bcrypt to hash passwords/PINs internally. Admin/Secretary creates users via a server-side RPC (with Service Role authorization) which uses `auth.admin.createUser()`.
- **Don't Hand-Roll Rate Limiting**: Supabase Auth has built-in protection against brute-force attacks on PIN logins (5 failed attempts locks the IP/user for 15 minutes).
- **Don't Hand-Roll Receipt Counter**: Use `receipt_number INT GENERATED ALWAYS AS IDENTITY` for auto-incrementing sequential invoice numbers.

---

## Common Pitfalls

- **RLS Recursion Loops**: Avoid calling functions in RLS that query the table being evaluated. Always check JWT claims or use helper functions with `SECURITY DEFINER` that avoid querying the policy table.
- **Cascading Soft Deletes**: Setting `ON DELETE CASCADE` on classes or teachers will hard-delete history. We use `ON DELETE SET NULL` on `classes.teacher_id` and an `is_active` boolean for soft deletes.
- **Cascade of Timetable Slots**: If a class is deleted, its timetable slots should cascade, but history (attendance/payments) must be preserved. Ensure foreign keys for `attendance_logs` and `payments` do NOT cascade deletes if records are needed for audits, or require soft-deletes of classes.

---

## Code Examples

### Helper for Creating Users by Admin/Secretary (Server-side RPC)
Since standard clients cannot write to `auth.users`, we create a `SECURITY DEFINER` RPC function that runs with service-role privileges:

```sql
CREATE OR REPLACE FUNCTION public.create_new_user(
  p_phone TEXT,
  p_pin TEXT,
  p_full_name TEXT,
  p_role TEXT
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_email TEXT;
BEGIN
  -- Validate caller has permission (Admin or Secretary only)
  IF NOT (get_jwt_role() IN ('superadmin', 'secretary')) THEN
    RAISE EXCEPTION 'Not authorized to create users';
  END IF;

  v_email := p_phone || '@itc.local';

  -- Create in auth.users
  INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_metadata,
    raw_user_meta_data,
    created_at,
    updated_at,
    phone,
    phone_confirmed_at
  )
  VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_pin, gen_salt('bf')),
    now(),
    jsonb_build_object('role', p_role),
    jsonb_build_object('full_name', p_full_name),
    now(),
    now(),
    p_phone,
    now()
  )
  RETURNING id INTO v_user_id;

  RETURN v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---
*Phase: 01-backend-db-schema-supabase*
*Research completed: 2026-05-23*
