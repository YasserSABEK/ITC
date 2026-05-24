-- ITC School Management System - Minimal Seed Data Script
-- Target: Supabase (PostgreSQL 15+)
-- NOTE: This script populates auth.users directly. It requires superuser (postgres) privileges.
-- Hashed password for all users is set to '123456'

-- Enable pgcrypto extension for salt generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Clear existing seed data (in reverse order of dependency)
TRUNCATE TABLE public.payments CASCADE;
TRUNCATE TABLE public.teacher_payouts CASCADE;
TRUNCATE TABLE public.attendance_logs CASCADE;
TRUNCATE TABLE public.student_subscriptions CASCADE;
TRUNCATE TABLE public.student_classes CASCADE;
TRUNCATE TABLE public.timetable_slots CASCADE;
TRUNCATE TABLE public.classes CASCADE;
TRUNCATE TABLE public.rooms CASCADE;
TRUNCATE TABLE public.subjects CASCADE;

-- Delete seed users from auth.users (cascades to public.users)
DELETE FROM auth.users WHERE email LIKE '%@itc.local';

-- =========================================================================
-- 1. Create Seed Users in auth.users (1 per category/role)
-- =========================================================================

-- Admin User: phone 0657504902
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'a0e0a0e0-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0657504902@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "superadmin"}'::jsonb,
    '{"full_name": "المدير العام"}'::jsonb,
    now(),
    now(),
    '0657504902',
    now(),
    false
);

-- Secretary: phone 0666666666
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'a0e0a0e0-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0666666666@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "secretary"}'::jsonb,
    '{"full_name": "فاطمة (سكرتيرة)"}'::jsonb,
    now(),
    now(),
    '0666666666',
    now(),
    false
);

-- Teacher Ahmed: phone 0777777777
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'a0e0a0e0-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0777777777@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "teacher"}'::jsonb,
    '{"full_name": "أستاذ أحمد"}'::jsonb,
    now(),
    now(),
    '0777777777',
    now(),
    false
);

-- Student Mohamed: phone 0111111111
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'b0f0b0f0-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0111111111@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "student"}'::jsonb,
    '{"full_name": "الطالب محمد"}'::jsonb,
    now(),
    now(),
    '0111111111',
    now(),
    false
);

-- =========================================================================
-- 2. Subjects & Rooms
-- =========================================================================

INSERT INTO public.subjects (id, name) VALUES 
    ('c0e0c0e0-0000-0000-0000-000000000001', 'English')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.rooms (id, name, capacity) VALUES 
    ('d0e0d0e0-0000-0000-0000-000000000001', 'Salle 1 Kids', 12)
ON CONFLICT (name) DO NOTHING;

-- =========================================================================
-- 3. Classes
-- =========================================================================

INSERT INTO public.classes (id, name, teacher_id, subject_id, price_per_8_sessions, teacher_pay_per_student)
VALUES 
    ('e0e0e0e0-0000-0000-0000-000000000001', 'A1 English', 'a0e0a0e0-0000-0000-0000-000000000003', 'c0e0c0e0-0000-0000-0000-000000000001', 2500, 1000);

-- =========================================================================
-- 4. Timetable Slots
-- =========================================================================

INSERT INTO public.timetable_slots (class_id, room_id, day_of_week, start_time, end_time)
VALUES 
    ('e0e0e0e0-0000-0000-0000-000000000001', 'd0e0d0e0-0000-0000-0000-000000000001', 0, '08:00:00', '09:30:00');

-- =========================================================================
-- 5. Student Enrollments
-- =========================================================================

INSERT INTO public.student_classes (student_id, class_id)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001');

-- =========================================================================
-- 6. Student Subscriptions
-- =========================================================================

INSERT INTO public.student_subscriptions (id, student_id, class_id, sessions_remaining, status, created_at)
VALUES 
    ('f0f0f0f0-0000-0000-0000-000000000001', 'b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001', 8, 'active', now() - INTERVAL '5 days');

-- =========================================================================
-- 7. Cash Receipts Ledger
-- =========================================================================

INSERT INTO public.payments (student_id, class_id, subscription_id, amount, processed_by, created_at)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001', 'f0f0f0f0-0000-0000-0000-000000000001', 2500, 'a0e0a0e0-0000-0000-0000-000000000002', now() - INTERVAL '5 days');

-- =========================================================================
-- 8. Attendance Logs (Simulating 1 lesson)
-- =========================================================================

-- Mohamed attends A1 English (Lesson 1) - remaining goes from 8 to 7
INSERT INTO public.attendance_logs (student_id, class_id, date, is_present, marked_by)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001', now() - INTERVAL '3 days', true, 'a0e0a0e0-0000-0000-0000-000000000003');
