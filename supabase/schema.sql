-- ITC School Management System - Database Schema
-- Target: Supabase (PostgreSQL 15+)

-- Enable UUID generation extension if not present
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 1. Helper Functions (Security Definern, avoids RLS recursion loops)
-- =========================================================================

-- Retrieves the custom role stored inside the app_metadata of the JWT.
-- Standard users cannot edit their app_metadata, making this secure for RLS.
CREATE OR REPLACE FUNCTION public.get_jwt_role()
RETURNS text AS $$
  SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'student');
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- =========================================================================
-- 2. Core Tables
-- =========================================================================

-- Users table (Public profile, mirrors auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('superadmin', 'secretary', 'teacher', 'student')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Subjects table (e.g. English, French, Math)
CREATE TABLE public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Rooms table (6 physical rooms at the school)
CREATE TABLE public.rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE, -- e.g., 'Salle 1 Kids', 'Salle 4 Bleu'
    capacity INTEGER NOT NULL DEFAULT 15 CHECK (capacity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Classes table
CREATE TABLE public.classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL, -- e.g., 'A1', 'Decibel 4', 'grp 3'
    teacher_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
    price_per_8_sessions INTEGER NOT NULL DEFAULT 2500 CHECK (price_per_8_sessions BETWEEN 0 AND 50000), -- price in DZD
    teacher_pay_per_student INTEGER NOT NULL DEFAULT 1000 CHECK (teacher_pay_per_student BETWEEN 0 AND 50000), -- teacher pay in DZD
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_teacher_pay CHECK (teacher_pay_per_student <= price_per_8_sessions)
);

-- Timetable Slots (Weekly schedule grid)
-- Decoupled from classes having a single room_id, allowing a class to occur in different rooms on different days
CREATE TABLE public.timetable_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE RESTRICT,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Saturday, 1=Sunday, ..., 6=Friday
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_time_order CHECK (start_time < end_time),
    -- Prevent double booking: same room, same day of week, same start time
    CONSTRAINT uq_room_booking UNIQUE (room_id, day_of_week, start_time)
);

-- Student Classes Enrollment Junction (Many-to-Many)
CREATE TABLE public.student_classes (
    student_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, class_id)
);

-- Student Subscriptions (Tracks remaining prepaid sessions in blocks of 8)
CREATE TABLE public.student_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    sessions_remaining INTEGER NOT NULL DEFAULT 8 CHECK (sessions_remaining BETWEEN 0 AND 8),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Attendance Logs
CREATE TABLE public.attendance_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES public.student_subscriptions(id) ON DELETE CASCADE,
    session_number INTEGER NOT NULL CHECK (session_number BETWEEN 1 AND 8), -- Auto-computed by trigger
    date DATE NOT NULL DEFAULT (CURRENT_DATE AT TIME ZONE 'Africa/Algiers'),
    is_present BOOLEAN NOT NULL DEFAULT true,
    marked_by UUID REFERENCES public.users(id) ON DELETE SET NULL, -- Teacher who marked attendance
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Prevent marking attendance for the same session block twice
    CONSTRAINT uq_attendance_session UNIQUE (student_id, class_id, subscription_id, session_number)
);

-- Teacher Payouts (The Yellow Highlighter ledger)
CREATE TABLE public.teacher_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES public.student_subscriptions(id) ON DELETE CASCADE,
    amount INTEGER NOT NULL CHECK (amount >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
    paid_at TIMESTAMPTZ,
    paid_by UUID REFERENCES public.users(id) ON DELETE SET NULL, -- Admin who paid
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Payments (Cash ledger at register)
CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_number INTEGER GENERATED ALWAYS AS IDENTITY, -- Auto-increment receipt numbers for parents
    student_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES public.student_subscriptions(id) ON DELETE SET NULL,
    amount INTEGER NOT NULL CHECK (amount BETWEEN 0 AND 50000), -- Price in DZD, with sanity check limit
    processed_by UUID REFERENCES public.users(id) ON DELETE SET NULL, -- Secretary/Admin
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================================
-- 3. Indexes for Performance Optimization
-- =========================================================================

CREATE INDEX idx_users_phone ON public.users(phone);
CREATE INDEX idx_classes_teacher ON public.classes(teacher_id);
CREATE INDEX idx_timetable_slots_room_day ON public.timetable_slots(room_id, day_of_week);
CREATE INDEX idx_student_classes_class ON public.student_classes(class_id);
CREATE INDEX idx_subscriptions_lookup ON public.student_subscriptions(student_id, class_id, status);
CREATE INDEX idx_attendance_date ON public.attendance_logs(date);
CREATE INDEX idx_attendance_subscription ON public.attendance_logs(subscription_id);
CREATE INDEX idx_payouts_teacher_status ON public.teacher_payouts(teacher_id, status);
CREATE INDEX idx_payments_student ON public.payments(student_id);
CREATE INDEX idx_payments_created ON public.payments(created_at);

-- =========================================================================
-- 4. Shared Trigger Functions & Common Triggers
-- =========================================================================

-- Trigger to automatically update updated_at timestamps on modification
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_classes_updated_at BEFORE UPDATE ON public.classes
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_subscriptions_updated_at BEFORE UPDATE ON public.student_subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
