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
        raw_app_metadata,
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
