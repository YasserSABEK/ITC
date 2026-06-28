-- 1. Add required fields to the classes table for the relational timetable
ALTER TABLE public.classes 
ADD COLUMN IF NOT EXISTS subject text,
ADD COLUMN IF NOT EXISTS level_group text,
ADD COLUMN IF NOT EXISTS teacher_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS day_of_week integer CHECK (day_of_week >= 0 AND day_of_week <= 6),
ADD COLUMN IF NOT EXISTS start_time time without time zone,
ADD COLUMN IF NOT EXISTS end_time time without time zone;

-- 2. Modify the handle_attendance_and_payouts trigger to handle DELETE (Undo Attendance) operations
CREATE OR REPLACE FUNCTION handle_attendance_and_payouts()
RETURNS TRIGGER AS $$
DECLARE
    found_sub_id uuid;
    current_sessions integer;
    tech_id uuid;
BEGIN
    -- IF DELETING (Undo Attendance)
    IF TG_OP = 'DELETE' THEN
        IF OLD.subscription_id IS NOT NULL THEN
            UPDATE public.student_subscriptions
            SET sessions_remaining = sessions_remaining + 1,
                status = 'active', 
                completed_at = NULL
            WHERE id = OLD.subscription_id;
            
            -- Delete the associated payout if it was just created (not paid yet)
            DELETE FROM public.teacher_payouts
            WHERE subscription_id = OLD.subscription_id 
              AND is_paid_by_mother = false;
        END IF;
        RETURN OLD;
    END IF;

    -- IF INSERTING (New Attendance)
    IF TG_OP = 'INSERT' THEN
        -- 1. Find the active subscription for this student in this class
        SELECT id, sessions_remaining INTO found_sub_id, current_sessions
        FROM public.student_subscriptions
        WHERE student_id = NEW.student_id 
          AND class_id = NEW.class_id 
          AND status = 'active'
        ORDER BY created_at ASC
        LIMIT 1;

        IF found_sub_id IS NOT NULL THEN
            -- Link the attendance log to the specific subscription
            NEW.subscription_id := found_sub_id;
            
            -- Decrement the count
            current_sessions := current_sessions - 1;

            IF current_sessions <= 0 THEN
                -- Complete the subscription
                UPDATE public.student_subscriptions
                SET sessions_remaining = 0,
                    status = 'completed',
                    completed_at = now()
                WHERE id = found_sub_id;

                -- Get teacher_id for the payout
                SELECT teacher_id INTO tech_id
                FROM public.classes
                WHERE id = NEW.class_id;

                -- Create the Payout record
                IF tech_id IS NOT NULL THEN
                    INSERT INTO public.teacher_payouts 
                        (teacher_id, student_id, class_id, subscription_id)
                    VALUES 
                        (tech_id, NEW.student_id, NEW.class_id, found_sub_id);
                END IF;
                
            ELSE
                UPDATE public.student_subscriptions
                SET sessions_remaining = current_sessions
                WHERE id = found_sub_id;
            END IF;
        END IF;
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger to handle both INSERT and DELETE
DROP TRIGGER IF EXISTS on_attendance_taken ON public.attendance_logs;
CREATE TRIGGER on_attendance_taken
    BEFORE INSERT OR DELETE ON public.attendance_logs
    FOR EACH ROW
    EXECUTE FUNCTION handle_attendance_and_payouts();

-- 3. Create RPC to bypass "auto-login" when Admin creates users
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.create_user_by_admin(
    p_phone text,
    p_password text,
    p_full_name text,
    p_role text
) RETURNS uuid AS $$
DECLARE
    new_user_id uuid;
BEGIN
    -- Insert into auth.users directly (Security Definer allows this)
    -- We use a fake email based on the phone number since email is often required by auth.users schema
    INSERT INTO auth.users (
        instance_id, id, aud, role, email, encrypted_password, 
        email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data
    ) VALUES (
        '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 
        p_phone || '@itc.dz', crypt(p_password, gen_salt('bf')), 
        now(), now(), now(), 
        '{"provider":"email","providers":["email"]}'::jsonb, 
        ('{"phone":"'|| p_phone ||'"}')::jsonb
    ) RETURNING id INTO new_user_id;

    -- Insert into our public.users profile table
    INSERT INTO public.users (id, full_name, phone_username, role, pin_hash) 
    VALUES (new_user_id, p_full_name, p_phone, p_role, p_password);

    RETURN new_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
