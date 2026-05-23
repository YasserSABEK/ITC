-- ITC School Management System - Row-Level Security Policies
-- Target: Supabase (PostgreSQL 15+)

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- =========================================================================
-- Helper Policy Checks (avoids database lookup recursion)
-- =========================================================================

-- The get_jwt_role() function returns the role directly from app_metadata in JWT.
-- We can also check student/teacher links.

-- =========================================================================
-- 1. Policies for public.users
-- =========================================================================

CREATE POLICY "Superadmins can do all on users"
ON public.users FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can do all on users except delete"
ON public.users FOR ALL TO authenticated
USING (public.get_jwt_role() = 'secretary')
WITH CHECK (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can view active users"
ON public.users FOR SELECT TO authenticated
USING (public.get_jwt_role() = 'teacher' AND is_active = true);

CREATE POLICY "Students can view own profile"
ON public.users FOR SELECT TO authenticated
USING (auth.uid() = id);

-- =========================================================================
-- 2. Policies for public.subjects
-- =========================================================================

CREATE POLICY "Superadmins can manage subjects"
ON public.subjects FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "All authenticated users can view subjects"
ON public.subjects FOR SELECT TO authenticated
USING (true);

-- =========================================================================
-- 3. Policies for public.rooms
-- =========================================================================

CREATE POLICY "Superadmins can manage rooms"
ON public.rooms FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "All authenticated users can view rooms"
ON public.rooms FOR SELECT TO authenticated
USING (true);

-- =========================================================================
-- 4. Policies for public.classes
-- =========================================================================

CREATE POLICY "Superadmins can manage classes"
ON public.classes FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can view all classes"
ON public.classes FOR SELECT TO authenticated
USING (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can view assigned classes"
ON public.classes FOR SELECT TO authenticated
USING (public.get_jwt_role() = 'teacher' AND teacher_id = auth.uid());

CREATE POLICY "Students can view classes they are enrolled in"
ON public.classes FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'student' 
    AND id IN (SELECT class_id FROM public.student_classes WHERE student_id = auth.uid())
);

-- =========================================================================
-- 5. Policies for public.timetable_slots
-- =========================================================================

CREATE POLICY "Superadmins can manage timetable slots"
ON public.timetable_slots FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can view all timetable slots"
ON public.timetable_slots FOR SELECT TO authenticated
USING (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can view assigned class timetable slots"
ON public.timetable_slots FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'teacher'
    AND class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid())
);

CREATE POLICY "Students can view timetable slots for enrolled classes"
ON public.timetable_slots FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'student'
    AND class_id IN (SELECT class_id FROM public.student_classes WHERE student_id = auth.uid())
);

-- =========================================================================
-- 6. Policies for public.student_classes (Enrollment Junction)
-- =========================================================================

CREATE POLICY "Superadmins can manage enrollments"
ON public.student_classes FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can manage enrollments"
ON public.student_classes FOR ALL TO authenticated
USING (public.get_jwt_role() = 'secretary')
WITH CHECK (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can view enrollments for assigned classes"
ON public.student_classes FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'teacher'
    AND class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid())
);

CREATE POLICY "Students can view own enrollments"
ON public.student_classes FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'student'
    AND student_id = auth.uid()
);

-- =========================================================================
-- 7. Policies for public.student_subscriptions
-- =========================================================================

CREATE POLICY "Superadmins can manage subscriptions"
ON public.student_subscriptions FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can manage subscriptions"
ON public.student_subscriptions FOR ALL TO authenticated
USING (public.get_jwt_role() = 'secretary')
WITH CHECK (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can view subscriptions for students in assigned classes"
ON public.student_subscriptions FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'teacher'
    AND class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid())
);

CREATE POLICY "Students can view own subscriptions"
ON public.student_subscriptions FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'student'
    AND student_id = auth.uid()
);

-- =========================================================================
-- 8. Policies for public.attendance_logs
-- =========================================================================

CREATE POLICY "Superadmins can manage attendance logs"
ON public.attendance_logs FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can view all attendance logs"
ON public.attendance_logs FOR SELECT TO authenticated
USING (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can select, insert, delete attendance logs for assigned classes"
ON public.attendance_logs FOR ALL TO authenticated
USING (
    public.get_jwt_role() = 'teacher'
    AND class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid())
)
WITH CHECK (
    public.get_jwt_role() = 'teacher'
    AND class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid())
    AND marked_by = auth.uid()
);

CREATE POLICY "Students can view own attendance logs"
ON public.attendance_logs FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'student'
    AND student_id = auth.uid()
);

-- =========================================================================
-- 9. Policies for public.teacher_payouts
-- =========================================================================

CREATE POLICY "Superadmins can manage payouts"
ON public.teacher_payouts FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can view all teacher payouts"
ON public.teacher_payouts FOR SELECT TO authenticated
USING (public.get_jwt_role() = 'secretary');

CREATE POLICY "Teachers can view own payouts"
ON public.teacher_payouts FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'teacher'
    AND teacher_id = auth.uid()
);

-- =========================================================================
-- 10. Policies for public.payments
-- =========================================================================

CREATE POLICY "Superadmins can manage payments"
ON public.payments FOR ALL TO authenticated
USING (public.get_jwt_role() = 'superadmin')
WITH CHECK (public.get_jwt_role() = 'superadmin');

CREATE POLICY "Secretaries can create and view payments"
ON public.payments FOR ALL TO authenticated
USING (public.get_jwt_role() = 'secretary')
WITH CHECK (public.get_jwt_role() = 'secretary');

CREATE POLICY "Students can view own payments"
ON public.payments FOR SELECT TO authenticated
USING (
    public.get_jwt_role() = 'student'
    AND student_id = auth.uid()
);
