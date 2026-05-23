# Phase 1: Database Schema & Triggers - Context

**Gathered:** 2026-05-23
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the complete PostgreSQL backend on Supabase: every table, trigger function, RLS policy, and seed record. After this phase, the database is production-ready — the app can authenticate users, track attendance, auto-decrement subscriptions, auto-create teacher payouts, and enforce role-based access.

</domain>

<decisions>
## Implementation Decisions

### 1. Auth Architecture (Option A: Supabase Auth with phone→email mapping)

We use Supabase Auth under the hood to get real JWTs and working RLS:
- **Email mapping**: Phone `0555555555` → email `0555555555@itc.local`
- **Password**: The 6-digit PIN is the password. Supabase Auth bcrypt-hashes it internally.
- **Login**: App calls `supabase.auth.signInWithPassword({ email: '{phone}@itc.local', password: '{pin}' })`
- **User creation**: Admin/Secretary creates users via an Edge Function or server-side RPC that calls `supabase.auth.admin.createUser()` to create the auth.users row, then inserts into our public `users` table with the same `id`.
- **RLS**: Works naturally because `auth.uid()` is populated from the JWT.
- **Rate limiting**: Supabase Auth has built-in rate limiting (5 failed attempts → lockout). No custom implementation needed.
- **Session persistence**: Expo SecureStore stores the refresh token. `supabase.auth.getSession()` on app launch.

### 2. Table Structure

All tables use `uuid` primary keys (matching Supabase auth.users.id for the users table). All tables have `created_at` and `updated_at` timestamps.

#### `users` (public profile table, mirrors auth.users)
- `id` UUID PRIMARY KEY — same as auth.users.id
- `full_name` TEXT NOT NULL
- `role` TEXT NOT NULL CHECK (role IN ('superadmin', 'secretary', 'teacher', 'student'))
- `phone` TEXT UNIQUE NOT NULL — the actual phone number (e.g., '0555555555')
- `is_active` BOOLEAN DEFAULT true — soft delete flag
- `created_at` TIMESTAMPTZ DEFAULT now()
- `updated_at` TIMESTAMPTZ DEFAULT now()

#### `subjects`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `name` TEXT NOT NULL UNIQUE — e.g., 'English', 'French', 'Mathematics'
- `created_at` TIMESTAMPTZ DEFAULT now()

#### `rooms`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `name` TEXT NOT NULL — e.g., 'Salle 1 Kids', 'Salle 4 Bleu'
- `capacity` INTEGER — optional, for future validation
- `created_at` TIMESTAMPTZ DEFAULT now()

#### `classes`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `name` TEXT NOT NULL — e.g., 'A1', 'Decibel 4', 'grp 3'
- `teacher_id` UUID REFERENCES users(id) ON DELETE SET NULL
- `subject_id` UUID REFERENCES subjects(id) ON DELETE CASCADE
- `price_per_8_sessions` INTEGER NOT NULL DEFAULT 2500 — in DZD
- `teacher_pay_per_student` INTEGER NOT NULL DEFAULT 1000 — in DZD
- `is_active` BOOLEAN DEFAULT true — soft delete
- `created_at` TIMESTAMPTZ DEFAULT now()
- `updated_at` TIMESTAMPTZ DEFAULT now()
- **NOTE**: No `room_id` here. A class can happen in different rooms on different days. Room lives on `timetable_slots`.

#### `timetable_slots`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `class_id` UUID REFERENCES classes(id) ON DELETE CASCADE
- `room_id` UUID REFERENCES rooms(id) ON DELETE SET NULL
- `day_of_week` INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6) — 0=Saturday (Algerian week), stored as integer for sorting
- `start_time` TIME NOT NULL
- `end_time` TIME NOT NULL
- UNIQUE(room_id, day_of_week, start_time) — prevent double-booking a room

#### `student_classes` (enrollment junction — many-to-many)
- `student_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `class_id` UUID REFERENCES classes(id) ON DELETE CASCADE
- `enrolled_at` TIMESTAMPTZ DEFAULT now()
- PRIMARY KEY (student_id, class_id)

#### `student_subscriptions`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `student_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `class_id` UUID REFERENCES classes(id) ON DELETE CASCADE
- `sessions_remaining` INTEGER NOT NULL DEFAULT 8 CHECK (sessions_remaining >= 0)
- `status` TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed'))
- `created_at` TIMESTAMPTZ DEFAULT now()
- `updated_at` TIMESTAMPTZ DEFAULT now()

#### `attendance_logs`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `student_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `class_id` UUID REFERENCES classes(id) ON DELETE CASCADE
- `session_number` INTEGER NOT NULL CHECK (session_number BETWEEN 1 AND 8) — auto-computed by trigger
- `date` DATE NOT NULL DEFAULT (CURRENT_DATE AT TIME ZONE 'Africa/Algiers')
- `is_present` BOOLEAN NOT NULL DEFAULT true
- `marked_by` UUID REFERENCES users(id) — the teacher who marked it
- `subscription_id` UUID REFERENCES student_subscriptions(id) — which subscription was decremented
- `created_at` TIMESTAMPTZ DEFAULT now()
- UNIQUE(student_id, class_id, session_number, subscription_id) — prevent double-marking same session

#### `teacher_payouts`
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `teacher_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `class_id` UUID REFERENCES classes(id) ON DELETE CASCADE
- `student_id` UUID REFERENCES users(id) ON DELETE CASCADE — which student's block triggered this
- `subscription_id` UUID REFERENCES student_subscriptions(id) ON DELETE CASCADE
- `amount` INTEGER NOT NULL — in DZD (from classes.teacher_pay_per_student)
- `status` TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid'))
- `paid_at` TIMESTAMPTZ — NULL until admin marks it paid
- `paid_by` UUID REFERENCES users(id) — which admin marked it
- `created_at` TIMESTAMPTZ DEFAULT now()

#### `payments` (cash ledger — the secretary's receipt book)
- `id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- `receipt_number` INTEGER GENERATED ALWAYS AS IDENTITY — auto-incrementing receipt #
- `student_id` UUID REFERENCES users(id) ON DELETE CASCADE
- `class_id` UUID REFERENCES classes(id) ON DELETE CASCADE
- `subscription_id` UUID REFERENCES student_subscriptions(id) — links to the subscription this payment created
- `amount` INTEGER NOT NULL CHECK (amount > 0 AND amount <= 50000) — DZD, with sanity cap
- `processed_by` UUID REFERENCES users(id) — which secretary recorded it
- `created_at` TIMESTAMPTZ DEFAULT now()

### 3. Trigger Logic

#### `handle_attendance_insert()` — BEFORE INSERT on attendance_logs
1. Find the oldest active `student_subscriptions` for matching `student_id` + `class_id` where `sessions_remaining > 0` and `status = 'active'`. If none found, raise exception: 'No active subscription'.
2. Compute `session_number` = 9 - sessions_remaining (so if 8 remaining → session 1, if 1 remaining → session 8).
3. Set `NEW.session_number` and `NEW.subscription_id` on the trigger row.
4. Decrement `sessions_remaining` by 1 on the subscription.
5. Update `updated_at` on the subscription.
6. If `sessions_remaining` hits 0, set `status = 'completed'` on the subscription.
7. If subscription just completed (sessions_remaining = 0), INSERT a new `teacher_payouts` row with amount from `classes.teacher_pay_per_student`, status 'pending'.

#### `handle_attendance_delete()` — AFTER DELETE on attendance_logs
1. Find the subscription referenced by `OLD.subscription_id`.
2. Increment `sessions_remaining` by 1.
3. If `status` was 'completed', revert to 'active'.
4. Update `updated_at` on the subscription.
5. Find any `teacher_payouts` for this subscription where `status = 'pending'`. Delete it. If the payout status is 'paid', raise exception: 'Cannot undo — teacher payout already marked as paid'.

#### `handle_updated_at()` — BEFORE UPDATE trigger on tables with updated_at
- Sets `NEW.updated_at = now()`.

### 4. RLS Policies

Since we use Supabase Auth (Option A), `auth.uid()` is the logged-in user's UUID. We store the user's role in `public.users.role`.

Helper function: `get_user_role()` returns `(SELECT role FROM public.users WHERE id = auth.uid())`.

- **superadmin**: Full access to everything (SELECT, INSERT, UPDATE, DELETE on all tables).
- **secretary**: Full access to `users` (students only), `student_classes`, `student_subscriptions`, `attendance_logs` (read), `payments` (full), `timetable_slots` (read), `classes` (read), `subjects` (read), `rooms` (read).
- **teacher**: Read own classes (`classes.teacher_id = auth.uid()`), read/write `attendance_logs` for own classes, read `student_classes` for own classes, read `timetable_slots` for own classes, read `student_subscriptions` for students in own classes.
- **student**: Read own data only (`users.id = auth.uid()`), read own `student_classes`, own `student_subscriptions`, own `attendance_logs`, own `payments`, own `timetable_slots` (via enrolled classes).

### 5. Indexes

- `users(phone)` — login lookup
- `student_subscriptions(student_id, class_id, status)` — trigger lookup
- `attendance_logs(student_id, class_id, date)` — daily roster
- `timetable_slots(day_of_week, room_id)` — timetable grid queries
- `teacher_payouts(teacher_id, status)` — admin payout dashboard
- `payments(created_at)` — daily ledger queries
- `classes(teacher_id)` — teacher's class list

### Claude's Discretion
- Exact index types (btree vs hash) — use btree for all.
- Whether to use `gen_random_uuid()` or `uuid_generate_v4()` — use `gen_random_uuid()` (built-in, no extension needed).

</decisions>

<canonical_refs>
## Canonical References

### Source Documents
- `ITC.md` — Original requirements document with physical sheet formats, room names, time slots, user profiles
- `.planning/PROJECT.md` — Auth architecture decision (Option A), tech stack pins, business rules
- `schema.sql` — Old schema for reference (will be completely replaced)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- None (greenfield rebuild). Old `schema.sql` and `seed.sql` will be completely replaced.

### Established Patterns
- Old schema had `subjects` table (English, French, Mathematics) — must restore.
- Old schema had `student_classes` junction table — must restore.
- Old schema had `timetable_slots` with `day_of_week` as TEXT (Arabic day names) — changing to INTEGER for sorting.
- Old schema had `payments` ledger with `processed_by` — keeping that pattern.
- Old `seed.sql` had plaintext PINs — **must NOT repeat**. New seed uses Supabase Auth `admin.createUser()` which handles hashing.

</code_context>

<specifics>
## Specific Ideas

- The trigger must correctly target the matching `class_id` and pick the oldest active subscription row (by `created_at ASC`).
- `session_number` is auto-computed (not user-input) to prevent data integrity issues.
- `receipt_number` uses PostgreSQL IDENTITY column for auto-incrementing sequential receipt numbers that parents expect.
- `day_of_week` uses 0=Saturday, 1=Sunday, ..., 5=Thursday, 6=Friday to match the Algerian work week.
- Room names are kept in French (Salle 1, Salle 2, etc.) as that's how the school physically labels them.
- Amount fields use INTEGER (DZD, no decimals — smallest unit is 1 dinar) with a sanity cap of 50,000 DZD to prevent typos.

</specifics>

<deferred>
## Deferred Ideas

- **Edge Function for user creation**: Admin creating users needs `supabase.auth.admin.createUser()` which requires the service role key. This MUST run server-side (Edge Function), never from the mobile app. Implementation deferred to Phase 2/3 (Auth + Admin Portal).
- **PIN change/reset flow**: Secretary should be able to reset a student's PIN. Deferred to Phase 4 (Secretary Portal).

</deferred>

---

*Phase: 01-backend-db-schema-supabase*
*Context gathered: 2026-05-23 — rewritten after CTO audit feedback*
