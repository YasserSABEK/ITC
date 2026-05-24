-- ITC School Management System - Database Triggers
-- Target: Supabase (PostgreSQL 15+)

-- =========================================================================
-- 1. Sync auth.users to public.users Triggers
-- =========================================================================

-- Trigger function to handle syncing new users from auth.users to public.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT;
    v_full_name TEXT;
    v_phone TEXT;
BEGIN
    -- Extract values from user metadata and app metadata
    v_role := COALESCE(NEW.raw_app_meta_data->>'role', 'student');
    v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'مستخدم جديد');
    
    -- Extract phone. If phone field is empty, parse it from the email prefix (e.g., '0555555555@itc.local')
    v_phone := COALESCE(NEW.phone, REPLACE(NEW.email, '@itc.local', ''));

    INSERT INTO public.users (id, full_name, phone, role, is_active, created_at, updated_at)
    VALUES (
        NEW.id,
        v_full_name,
        v_phone,
        v_role,
        true,
        NEW.created_at,
        NEW.created_at
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function to handle updating public.users when auth.users is modified
CREATE OR REPLACE FUNCTION public.handle_update_user()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT;
    v_full_name TEXT;
    v_phone TEXT;
BEGIN
    v_role := COALESCE(NEW.raw_app_meta_data->>'role', 'student');
    v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'مستخدم جديد');
    v_phone := COALESCE(NEW.phone, REPLACE(NEW.email, '@itc.local', ''));

    UPDATE public.users
    SET
        full_name = v_full_name,
        phone = v_phone,
        role = v_role,
        updated_at = now()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create sync triggers
CREATE OR REPLACE TRIGGER trg_sync_new_user
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE TRIGGER trg_sync_update_user
    AFTER UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_update_user();


-- =========================================================================
-- 2. Attendance & Subscription triggers (The 8-Session Burn-down)
-- =========================================================================

-- Trigger function for decrementing sessions remaining upon marking attendance
CREATE OR REPLACE FUNCTION public.handle_attendance_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_subscription RECORD;
    v_teacher_pay_per_student INTEGER;
    v_teacher_id UUID;
BEGIN
    -- 1. Find the oldest active subscription for this student in this class
    SELECT id, sessions_remaining, status 
    FROM public.student_subscriptions
    WHERE student_id = NEW.student_id 
      AND class_id = NEW.class_id 
      AND status = 'active'
      AND sessions_remaining > 0
    ORDER BY created_at ASC
    LIMIT 1
    INTO v_subscription;

    -- 2. If no active subscription is found, block the attendance log insertion
    IF v_subscription.id IS NULL THEN
        RAISE EXCEPTION 'No active subscription found for student % in class %', NEW.student_id, NEW.class_id;
    END IF;

    -- 3. Populate NEW columns: session_number and subscription_id
    -- Session number goes from 1 to 8: (9 - current remaining)
    NEW.session_number := 9 - v_subscription.sessions_remaining;
    NEW.subscription_id := v_subscription.id;

    -- 4. Decrement sessions remaining
    UPDATE public.student_subscriptions
    SET 
        sessions_remaining = sessions_remaining - 1,
        status = CASE WHEN sessions_remaining - 1 = 0 THEN 'completed' ELSE 'active' END
    WHERE id = v_subscription.id;

    -- 5. If the subscription was completed (hit 0 sessions), create a teacher payout record
    IF v_subscription.sessions_remaining = 1 THEN
        -- Get payment rate & teacher assigned to the class
        SELECT teacher_id, teacher_pay_per_student
        FROM public.classes
        WHERE id = NEW.class_id
        INTO v_teacher_id, v_teacher_pay_per_student;

        IF v_teacher_id IS NOT NULL AND v_teacher_pay_per_student > 0 THEN
            INSERT INTO public.teacher_payouts (
                teacher_id,
                class_id,
                student_id,
                subscription_id,
                amount,
                status,
                created_at
            )
            VALUES (
                v_teacher_id,
                NEW.class_id,
                NEW.student_id,
                v_subscription.id,
                v_teacher_pay_per_student,
                'pending',
                now()
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for incrementing sessions remaining upon deleting/undoing attendance
CREATE OR REPLACE FUNCTION public.handle_attendance_delete()
RETURNS TRIGGER AS $$
DECLARE
    v_payout RECORD;
BEGIN
    -- 1. Restore the student's remaining sessions on the subscription
    UPDATE public.student_subscriptions
    SET 
        sessions_remaining = sessions_remaining + 1,
        status = 'active'
    WHERE id = OLD.subscription_id;

    -- 2. Check if a teacher payout was generated for this subscription block
    SELECT id, status 
    FROM public.teacher_payouts
    WHERE subscription_id = OLD.subscription_id
    INTO v_payout;

    IF v_payout.id IS NOT NULL THEN
        -- If payout is pending, we can safely delete it
        IF v_payout.status = 'pending' THEN
            DELETE FROM public.teacher_payouts 
            WHERE id = v_payout.id;
        -- If payout has already been paid, block deletion (undo protection)
        ELSIF v_payout.status = 'paid' THEN
            RAISE EXCEPTION 'Cannot delete attendance log. The teacher payout associated with this subscription block has already been paid.';
        END IF;
    END IF;

    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Create attendance triggers
CREATE OR REPLACE TRIGGER trg_attendance_insert
    BEFORE INSERT ON public.attendance_logs
    FOR EACH ROW EXECUTE FUNCTION public.handle_attendance_insert();

CREATE OR REPLACE TRIGGER trg_attendance_delete
    AFTER DELETE ON public.attendance_logs
    FOR EACH ROW EXECUTE FUNCTION public.handle_attendance_delete();
