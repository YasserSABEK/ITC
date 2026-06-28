-- Create student_subscriptions table (Secretary Inflow)
CREATE TABLE public.student_subscriptions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
    amount_paid numeric(10,2) NOT NULL,
    sessions_remaining integer DEFAULT 8,
    status text DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    completed_at timestamp with time zone
);

ALTER TABLE public.student_subscriptions ENABLE ROW LEVEL SECURITY;

-- Create attendance_logs table (Teacher Burn-down)
CREATE TABLE public.attendance_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    subscription_id uuid REFERENCES public.student_subscriptions(id) ON DELETE SET NULL, 
    date date DEFAULT CURRENT_DATE NOT NULL,
    status text NOT NULL CHECK (status IN ('present', 'absent')),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

-- Create teacher_payouts table (Admin Outflow / Yellow Highlighter)
CREATE TABLE public.teacher_payouts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    teacher_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    student_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
    class_id uuid REFERENCES public.classes(id) ON DELETE CASCADE,
    subscription_id uuid REFERENCES public.student_subscriptions(id) ON DELETE CASCADE,
    cycle_completed_date timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    is_paid_by_mother boolean DEFAULT false,
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.teacher_payouts ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- THE 8-SESSION AUTOMATION TRIGGER
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION handle_attendance_and_payouts()
RETURNS TRIGGER AS $$
DECLARE
    found_sub_id uuid;
    current_sessions integer;
    tech_id uuid;
BEGIN
    -- Only process logic for new attendance logs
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

            -- Create the Payout record for the Mother to see
            IF tech_id IS NOT NULL THEN
                INSERT INTO public.teacher_payouts 
                    (teacher_id, student_id, class_id, subscription_id)
                VALUES 
                    (tech_id, NEW.student_id, NEW.class_id, found_sub_id);
            END IF;
            
        ELSE
            -- Just decrement the remaining sessions
            UPDATE public.student_subscriptions
            SET sessions_remaining = current_sessions
            WHERE id = found_sub_id;
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_attendance_taken
    BEFORE INSERT ON public.attendance_logs
    FOR EACH ROW
    EXECUTE FUNCTION handle_attendance_and_payouts();

-- Basic RLS Policies
CREATE POLICY "Enable read access for all" ON "public"."student_subscriptions" FOR SELECT USING (true);
CREATE POLICY "Enable all for authenticated users" ON "public"."student_subscriptions" FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all" ON "public"."attendance_logs" FOR SELECT USING (true);
CREATE POLICY "Enable all for authenticated users" ON "public"."attendance_logs" FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all" ON "public"."teacher_payouts" FOR SELECT USING (true);
CREATE POLICY "Enable all for authenticated users" ON "public"."teacher_payouts" FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
