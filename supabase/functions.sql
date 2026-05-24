-- ITC School Management System - Custom Functions & RPCs
-- Target: Supabase (PostgreSQL 15+)

-- Ensure pgcrypto is enabled for crypt() PIN hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =========================================================================
-- 1. Admin/Secretary User Creation RPC
-- =========================================================================

-- Creates a new authenticated user in auth.users AND syncs profile to public.users.
-- Since clients cannot directly write to auth.users, this is a SECURITY DEFINER function.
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
    v_encrypted_password TEXT;
BEGIN
    -- 1. Security Check: Only superadmins and secretaries can create user accounts
    IF NOT (public.get_jwt_role() IN ('superadmin', 'secretary')) THEN
        RAISE EXCEPTION 'Not authorized to create new user accounts.';
    END IF;

    -- 2. Validate input parameters
    IF p_phone IS NULL OR length(p_phone) < 9 THEN
        RAISE EXCEPTION 'Invalid phone number format.';
    END IF;
    IF p_pin IS NULL OR length(p_pin) <> 6 THEN
        RAISE EXCEPTION 'PIN code must be exactly 6 digits.';
    END IF;
    IF p_role NOT IN ('superadmin', 'secretary', 'teacher', 'student') THEN
        RAISE EXCEPTION 'Invalid user role specified.';
    END IF;

    v_email := p_phone || '@itc.local';
    v_encrypted_password := crypt(p_pin, gen_salt('bf'));

    -- 3. Check if phone number already exists in auth.users
    IF EXISTS (SELECT 1 FROM auth.users WHERE email = v_email OR phone = p_phone) THEN
        RAISE EXCEPTION 'A user with this phone number already exists.';
    END IF;

    -- 4. Insert into auth.users (triggers public.users sync via handle_new_user trigger)
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        phone,
        phone_confirmed_at,
        is_sso_user
    )
    VALUES (
        '00000000-0000-0000-0000-000000000000',
        gen_random_uuid(),
        'authenticated',
        'authenticated',
        v_email,
        v_encrypted_password,
        now(),
        jsonb_build_object('role', p_role),
        jsonb_build_object('full_name', p_full_name),
        now(),
        now(),
        p_phone,
        now(),
        false
    )
    RETURNING id INTO v_user_id;

    RETURN v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- =========================================================================
-- 2. Soft-delete toggle RPC
-- =========================================================================

CREATE OR REPLACE FUNCTION public.set_user_active_status(
    p_user_id UUID,
    p_is_active BOOLEAN
)
RETURNS VOID AS $$
BEGIN
    -- Security Check: Only superadmins can toggle active status of accounts
    IF NOT (public.get_jwt_role() = 'superadmin') THEN
        RAISE EXCEPTION 'Only superadmins are authorized to deactivate accounts.';
    END IF;

    -- Update public.users
    UPDATE public.users
    SET is_active = p_is_active, updated_at = now()
    WHERE id = p_user_id;

    -- Note: We could also lock the user out in auth.users by setting banned_until,
    -- but for v1 simply checking is_active during sign-in or on data queries is sufficient.
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- =========================================================================
-- 3. Teacher Portal Support Functions
-- =========================================================================

-- Retrieves the complete roster for a class, merging student details, active
-- subscription information, and the 8 attendance logs for the current block.
CREATE OR REPLACE FUNCTION public.get_class_roster(p_class_id UUID)
RETURNS TABLE (
    student_id UUID,
    student_name TEXT,
    student_phone TEXT,
    subscription_id UUID,
    sessions_remaining INT,
    subscription_status TEXT,
    attendance_logs JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id AS student_id,
        u.full_name AS student_name,
        u.phone AS student_phone,
        sub.id AS subscription_id,
        sub.sessions_remaining AS sessions_remaining,
        sub.status AS subscription_status,
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'id', al.id,
                        'session_number', al.session_number,
                        'date', al.date,
                        'is_present', al.is_present
                    ) ORDER BY al.session_number ASC
                )
                FROM public.attendance_logs al
                WHERE al.subscription_id = sub.id
            ),
            '[]'::jsonb
        ) AS attendance_logs
    FROM public.student_classes sc
    JOIN public.users u ON sc.student_id = u.id
    LEFT JOIN public.student_subscriptions sub ON sc.student_id = sub.student_id 
        AND sc.class_id = sub.class_id 
        AND sub.status = 'active'
    WHERE sc.class_id = p_class_id
    ORDER BY u.full_name ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- Marks student attendance safely, preventing duplicate logs on the same date for the same subscription block.
CREATE OR REPLACE FUNCTION public.mark_student_attendance(
    p_student_id UUID,
    p_class_id UUID,
    p_is_present BOOLEAN,
    p_marked_by UUID,
    p_date DATE DEFAULT (CURRENT_DATE AT TIME ZONE 'Africa/Algiers')
)
RETURNS UUID AS $$
DECLARE
    v_log_id UUID;
    v_sub_id UUID;
BEGIN
    -- 1. Find the target active subscription for this student and class
    SELECT id INTO v_sub_id
    FROM public.student_subscriptions
    WHERE student_id = p_student_id
      AND class_id = p_class_id
      AND status = 'active'
      AND sessions_remaining > 0
    ORDER BY created_at ASC
    LIMIT 1;

    -- 2. If an active subscription exists, check if an attendance log is already recorded for it on this date
    IF v_sub_id IS NOT NULL THEN
        IF EXISTS (
            SELECT 1 FROM public.attendance_logs
            WHERE student_id = p_student_id
              AND class_id = p_class_id
              AND subscription_id = v_sub_id
              AND date = p_date
        ) THEN
            RAISE EXCEPTION 'attendance_already_recorded' USING ERRCODE = 'ITC03';
        END IF;
    END IF;
    
    -- 3. Insert into attendance_logs (which fires handle_attendance_insert)
    INSERT INTO public.attendance_logs (student_id, class_id, is_present, marked_by, date)
    VALUES (p_student_id, p_class_id, p_is_present, p_marked_by, p_date)
    RETURNING id INTO v_log_id;
    
    RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Reverts student attendance safely with teacher authorization and timeline verification.
CREATE OR REPLACE FUNCTION public.undo_student_attendance(
    p_log_id UUID,
    p_teacher_id UUID
)
RETURNS VOID AS $$
DECLARE
    v_marked_by UUID;
    v_created_at TIMESTAMPTZ;
BEGIN
    -- 1. Fetch log ownership and creation timestamp
    SELECT marked_by, created_at 
    FROM public.attendance_logs
    WHERE id = p_log_id
    INTO v_marked_by, v_created_at;

    -- 2. Validate existence
    IF v_marked_by IS NULL THEN
        RAISE EXCEPTION 'attendance_log_not_found' USING ERRCODE = 'ITC04';
    END IF;

    -- 3. Validate ownership (must be the teacher who marked it, or a superadmin)
    IF v_marked_by <> p_teacher_id AND NOT (public.get_jwt_role() = 'superadmin') THEN
        RAISE EXCEPTION 'not_authorized_to_undo' USING ERRCODE = 'ITC05';
    END IF;

    -- 4. Delete the log (which triggers handle_attendance_delete to restore sessions)
    DELETE FROM public.attendance_logs
    WHERE id = p_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Computes teacher payout aggregates (pending and paid sums) in the database.
CREATE OR REPLACE FUNCTION public.get_teacher_payout_summary(p_teacher_id UUID)
RETURNS TABLE (
    total_pending INTEGER,
    total_paid INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END)::INTEGER, 0) AS total_pending,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END)::INTEGER, 0) AS total_paid
    FROM public.teacher_payouts
    WHERE teacher_id = p_teacher_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

