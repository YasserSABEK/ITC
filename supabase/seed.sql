-- ITC School Management System - Seed Data Script
-- Target: Supabase (PostgreSQL 15+)
-- NOTE: This script populates auth.users directly. It requires superuser (postgres) privileges.
-- Hashed password for all users is set to '123456' (using bcrypt hash: $2a$10$U.y2X4C/R8Xy7/d1uJj5IuB2C5qR47zG1234567890abcdefgh)
-- Or crypt('123456', gen_salt('bf'))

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
-- 1. Create Seed Users in auth.users
-- =========================================================================

-- Admin User: phone 0555555555
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'a0e0a0e0-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0555555555@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "superadmin"}'::jsonb,
    '{"full_name": "المدير العام"}'::jsonb,
    now(),
    now(),
    '0555555555',
    now(),
    false
);

-- Secretary: phone 0666666666
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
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
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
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

-- Teacher Kholoud: phone 0788888888
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'a0e0a0e0-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0788888888@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "teacher"}'::jsonb,
    '{"full_name": "أستاذة خلود"}'::jsonb,
    now(),
    now(),
    '0788888888',
    now(),
    false
);

-- Student Mohamed: phone 0111111111
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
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

-- Student Sara: phone 0122222222
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'b0f0b0f0-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0122222222@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "student"}'::jsonb,
    '{"full_name": "الطالبة سارة"}'::jsonb,
    now(),
    now(),
    '0122222222',
    now(),
    false
);

-- Student Youssef: phone 0133333333
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'b0f0b0f0-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0133333333@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "student"}'::jsonb,
    '{"full_name": "الطالب يوسف"}'::jsonb,
    now(),
    now(),
    '0133333333',
    now(),
    false
);

-- Student Meriem: phone 0144444444
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_metadata, raw_user_meta_data, created_at, updated_at, phone, phone_confirmed_at, is_sso_user)
VALUES (
    'b0f0b0f0-0000-0000-0000-000000000004',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    '0144444444@itc.local',
    crypt('123456', gen_salt('bf')),
    now(),
    '{"role": "student"}'::jsonb,
    '{"full_name": "الطالبة مريم"}'::jsonb,
    now(),
    now(),
    '0144444444',
    now(),
    false
);

-- =========================================================================
-- 2. Subjects & Rooms
-- =========================================================================

-- Re-assign block variables
INSERT INTO public.subjects (id, name) VALUES 
    ('c0e0c0e0-0000-0000-0000-000000000001', 'English'),
    ('c0e0c0e0-0000-0000-0000-000000000002', 'French'),
    ('c0e0c0e0-0000-0000-0000-000000000003', 'Mathematics')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.rooms (id, name, capacity) VALUES 
    ('d0e0d0e0-0000-0000-0000-000000000001', 'Salle 1 Kids', 12),
    ('d0e0d0e0-0000-0000-0000-000000000002', 'Salle 2 Petit', 10),
    ('d0e0d0e0-0000-0000-0000-000000000003', 'Salle 3 Longue', 15),
    ('d0e0d0e0-0000-0000-0000-000000000004', 'Salle 4 Bleu', 15)
ON CONFLICT (name) DO NOTHING;

-- =========================================================================
-- 3. Classes
-- =========================================================================

-- Fixed IDs for classes
INSERT INTO public.classes (id, name, teacher_id, subject_id, price_per_8_sessions, teacher_pay_per_student)
VALUES 
    ('e0e0e0e0-0000-0000-0000-000000000001', 'A1 English', 'a0e0a0e0-0000-0000-0000-000000000003', 'c0e0c0e0-0000-0000-0000-000000000001', 2500, 1000),
    ('e0e0e0e0-0000-0000-0000-000000000002', 'Decibel 4 French', 'a0e0a0e0-0000-0000-0000-000000000004', 'c0e0c0e0-0000-0000-0000-000000000002', 3000, 1200),
    ('e0e0e0e0-0000-0000-0000-000000000003', 'Let''s Go 1 Kids', 'a0e0a0e0-0000-0000-0000-000000000004', 'c0e0c0e0-0000-0000-0000-000000000001', 2500, 1000),
    ('e0e0e0e0-0000-0000-0000-000000000004', 'Math grp 3', 'a0e0a0e0-0000-0000-0000-000000000003', 'c0e0c0e0-0000-0000-0000-000000000003', 4000, 1500);

-- =========================================================================
-- 4. Timetable Slots
-- =========================================================================

INSERT INTO public.timetable_slots (class_id, room_id, day_of_week, start_time, end_time)
VALUES 
    -- Saturday
    ('e0e0e0e0-0000-0000-0000-000000000001', 'd0e0d0e0-0000-0000-0000-000000000001', 0, '08:00:00', '09:30:00'),
    ('e0e0e0e0-0000-0000-0000-000000000002', 'd0e0d0e0-0000-0000-0000-000000000002', 0, '09:30:00', '11:00:00'),
    -- Sunday
    ('e0e0e0e0-0000-0000-0000-000000000003', 'd0e0d0e0-0000-0000-0000-000000000001', 1, '14:00:00', '15:30:00'),
    ('e0e0e0e0-0000-0000-0000-000000000004', 'd0e0d0e0-0000-0000-0000-000000000003', 1, '15:30:00', '17:00:00'),
    -- Tuesday
    ('e0e0e0e0-0000-0000-0000-000000000001', 'd0e0d0e0-0000-0000-0000-000000000004', 3, '08:00:00', '09:30:00'),
    ('e0e0e0e0-0000-0000-0000-000000000002', 'd0e0d0e0-0000-0000-0000-000000000002', 3, '09:30:00', '11:00:00'),
    -- Wednesday
    ('e0e0e0e0-0000-0000-0000-000000000003', 'd0e0d0e0-0000-0000-0000-000000000001', 4, '14:00:00', '15:30:00'),
    ('e0e0e0e0-0000-0000-0000-000000000004', 'd0e0d0e0-0000-0000-0000-000000000003', 4, '17:00:00', '18:30:00');

-- =========================================================================
-- 5. Student Enrollments
-- =========================================================================

INSERT INTO public.student_classes (student_id, class_id)
VALUES 
    -- Mohamed in English and French
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001'),
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000002'),
    -- Sara in French and Let's Go Kids
    ('b0f0b0f0-0000-0000-0000-000000000002', 'e0e0e0e0-0000-0000-0000-000000000002'),
    ('b0f0b0f0-0000-0000-0000-000000000003', 'e0e0e0e0-0000-0000-0000-000000000003'),
    -- Youssef and Meriem in Math
    ('b0f0b0f0-0000-0000-0000-000000000003', 'e0e0e0e0-0000-0000-0000-000000000004'),
    ('b0f0b0f0-0000-0000-0000-000000000004', 'e0e0e0e0-0000-0000-0000-000000000004');

-- =========================================================================
-- 6. Student Subscriptions
-- =========================================================================

-- Subscriptions are generated when students pay cash at registration.
-- Mohamed's subscriptions
INSERT INTO public.student_subscriptions (id, student_id, class_id, sessions_remaining, status, created_at)
VALUES 
    ('f0f0f0f0-0000-0000-0000-000000000001', 'b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001', 8, 'active', now() - INTERVAL '5 days'),
    ('f0f0f0f0-0000-0000-0000-000000000002', 'b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000002', 8, 'active', now() - INTERVAL '4 days');

-- Sara's subscription
INSERT INTO public.student_subscriptions (id, student_id, class_id, sessions_remaining, status, created_at)
VALUES 
    ('f0f0f0f0-0000-0000-0000-000000000003', 'b0f0b0f0-0000-0000-0000-000000000002', 'e0e0e0e0-0000-0000-0000-000000000002', 8, 'active', now() - INTERVAL '3 days');

-- Youssef's subscription
INSERT INTO public.student_subscriptions (id, student_id, class_id, sessions_remaining, status, created_at)
VALUES 
    ('f0f0f0f0-0000-0000-0000-000000000004', 'b0f0b0f0-0000-0000-0000-000000000003', 'e0e0e0e0-0000-0000-0000-000000000004', 8, 'active', now() - INTERVAL '2 days');

-- =========================================================================
-- 7. Cash Receipts Ledger
-- =========================================================================

INSERT INTO public.payments (student_id, class_id, subscription_id, amount, processed_by, created_at)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001', 'f0f0f0f0-0000-0000-0000-000000000001', 2500, 'a0e0a0e0-0000-0000-0000-000000000002', now() - INTERVAL '5 days'),
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000002', 'f0f0f0f0-0000-0000-0000-000000000002', 3000, 'a0e0a0e0-0000-0000-0000-000000000002', now() - INTERVAL '4 days'),
    ('b0f0b0f0-0000-0000-0000-000000000002', 'e0e0e0e0-0000-0000-0000-000000000002', 'f0f0f0f0-0000-0000-0000-000000000003', 3000, 'a0e0a0e0-0000-0000-0000-000000000002', now() - INTERVAL '3 days'),
    ('b0f0b0f0-0000-0000-0000-000000000003', 'e0e0e0e0-0000-0000-0000-000000000004', 'f0f0f0f0-0000-0000-0000-000000000004', 4000, 'a0e0a0e0-0000-0000-0000-000000000002', now() - INTERVAL '2 days');

-- =========================================================================
-- 8. Attendance Logs (Simulating 3 lessons)
-- =========================================================================

-- Mohamed attends A1 English (Lesson 1) - remaining goes from 8 to 7
INSERT INTO public.attendance_logs (student_id, class_id, date, is_present, marked_by)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000001', now() - INTERVAL '3 days', true, 'a0e0a0e0-0000-0000-0000-000000000003');

-- Mohamed attends Decibel 4 French (Lesson 1) - remaining goes from 8 to 7
INSERT INTO public.attendance_logs (student_id, class_id, date, is_present, marked_by)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000001', 'e0e0e0e0-0000-0000-0000-000000000002', now() - INTERVAL '2 days', true, 'a0e0a0e0-0000-0000-0000-000000000004');

-- Sara attends Decibel 4 French (Lesson 1) - remaining goes from 8 to 7
INSERT INTO public.attendance_logs (student_id, class_id, date, is_present, marked_by)
VALUES 
    ('b0f0b0f0-0000-0000-0000-000000000002', 'e0e0e0e0-0000-0000-0000-000000000002', now() - INTERVAL '2 days', true, 'a0e0a0e0-0000-0000-0000-000000000004');
