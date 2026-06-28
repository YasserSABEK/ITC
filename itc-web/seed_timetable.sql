-- Seed script to populate the database with teachers, rooms, and classes 
-- from the handwritten timetables.
-- NOTE: This script uses the `create_user_by_admin` RPC to generate auth accounts,
-- which might take some time if there are many users. It uses `INSERT ON CONFLICT` where possible.
-- Passwords for all auto-generated teachers are set to '123456'.
-- Phone numbers are generated starting from 0500000001. You can update these later.

DO $$
DECLARE
    -- Room UUIDs
    r_salle1 uuid; r_salle2 uuid; r_salle3 uuid; r_salle4 uuid; r_salle5 uuid; r_salle6 uuid;
    
    -- Teacher UUIDs
    t_houda uuid; t_mounir uuid; t_lokman uuid; t_houria uuid; t_roumaissa uuid;
    t_ines uuid; t_islam uuid; t_yasmine uuid; t_ayoub uuid; t_zakaria uuid;
    t_nour uuid; t_chaima uuid; t_khouloud uuid; t_abrar uuid; t_meriem uuid;
    t_yassin uuid; t_imane uuid; t_hind uuid; t_ghaith uuid; t_amira uuid;
    t_maher uuid; t_yousra uuid; t_khadija uuid; t_mabrouk uuid; t_hajar uuid;
    t_abdellah uuid; t_zinab uuid; t_rawnaq uuid;
BEGIN
    -----------------------------------
    -- 1. Create Rooms
    -----------------------------------
    INSERT INTO public.rooms (name) VALUES ('SALLE 1 (Kids)') ON CONFLICT DO NOTHING;
    INSERT INTO public.rooms (name) VALUES ('SALLE 2 (Petit)') ON CONFLICT DO NOTHING;
    INSERT INTO public.rooms (name) VALUES ('SALLE 3 (Langue)') ON CONFLICT DO NOTHING;
    INSERT INTO public.rooms (name) VALUES ('SALLE 4 (Bleu)') ON CONFLICT DO NOTHING;
    INSERT INTO public.rooms (name) VALUES ('SALLE 5 (Bureau)') ON CONFLICT DO NOTHING;
    INSERT INTO public.rooms (name) VALUES ('SALLE 6 (VIP)') ON CONFLICT DO NOTHING;

    -- Fetch their UUIDs
    SELECT id INTO r_salle1 FROM public.rooms WHERE name = 'SALLE 1 (Kids)' LIMIT 1;
    SELECT id INTO r_salle2 FROM public.rooms WHERE name = 'SALLE 2 (Petit)' LIMIT 1;
    SELECT id INTO r_salle3 FROM public.rooms WHERE name = 'SALLE 3 (Langue)' LIMIT 1;
    SELECT id INTO r_salle4 FROM public.rooms WHERE name = 'SALLE 4 (Bleu)' LIMIT 1;
    SELECT id INTO r_salle5 FROM public.rooms WHERE name = 'SALLE 5 (Bureau)' LIMIT 1;
    SELECT id INTO r_salle6 FROM public.rooms WHERE name = 'SALLE 6 (VIP)' LIMIT 1;

    -----------------------------------
    -- 2. Create Teachers via the RPC
    -- (phone, password, full_name, role)
    -----------------------------------
    SELECT public.create_user_by_admin('0500000001', '123456', 'هدى (Houda)', 'teacher') INTO t_houda;
    SELECT public.create_user_by_admin('0500000002', '123456', 'منير (Mounir)', 'teacher') INTO t_mounir;
    SELECT public.create_user_by_admin('0500000003', '123456', 'لقمان (Lokman)', 'teacher') INTO t_lokman;
    SELECT public.create_user_by_admin('0500000004', '123456', 'حورية (Houria)', 'teacher') INTO t_houria;
    SELECT public.create_user_by_admin('0500000005', '123456', 'روميساء (Roumaissa)', 'teacher') INTO t_roumaissa;
    SELECT public.create_user_by_admin('0500000006', '123456', 'إيناس (Ines)', 'teacher') INTO t_ines;
    SELECT public.create_user_by_admin('0500000007', '123456', 'إسلام (Islam)', 'teacher') INTO t_islam;
    SELECT public.create_user_by_admin('0500000008', '123456', 'ياسمين (Yasmine)', 'teacher') INTO t_yasmine;
    SELECT public.create_user_by_admin('0500000009', '123456', 'أيوب (Ayoub)', 'teacher') INTO t_ayoub;
    SELECT public.create_user_by_admin('0500000010', '123456', 'زكرياء (Zakaria)', 'teacher') INTO t_zakaria;
    SELECT public.create_user_by_admin('0500000011', '123456', 'نور (Nour)', 'teacher') INTO t_nour;
    SELECT public.create_user_by_admin('0500000012', '123456', 'شيماء (Chaima)', 'teacher') INTO t_chaima;
    SELECT public.create_user_by_admin('0500000013', '123456', 'خلود (Khouloud)', 'teacher') INTO t_khouloud;
    SELECT public.create_user_by_admin('0500000014', '123456', 'أبرار (Abrar)', 'teacher') INTO t_abrar;
    SELECT public.create_user_by_admin('0500000015', '123456', 'مريم (Meriem)', 'teacher') INTO t_meriem;
    SELECT public.create_user_by_admin('0500000016', '123456', 'ياسين (Yassin)', 'teacher') INTO t_yassin;
    SELECT public.create_user_by_admin('0500000017', '123456', 'إيمان (Imane)', 'teacher') INTO t_imane;
    SELECT public.create_user_by_admin('0500000018', '123456', 'هند (Hind)', 'teacher') INTO t_hind;
    SELECT public.create_user_by_admin('0500000019', '123456', 'غيث (Ghaith)', 'teacher') INTO t_ghaith;
    SELECT public.create_user_by_admin('0500000020', '123456', 'أميرة (Amira)', 'teacher') INTO t_amira;
    SELECT public.create_user_by_admin('0500000021', '123456', 'ماهر (Maher)', 'teacher') INTO t_maher;
    SELECT public.create_user_by_admin('0500000022', '123456', 'يسرى (Yousra)', 'teacher') INTO t_yousra;
    SELECT public.create_user_by_admin('0500000023', '123456', 'خديجة (Khadija)', 'teacher') INTO t_khadija;
    SELECT public.create_user_by_admin('0500000024', '123456', 'مبروك (Mabrouk)', 'teacher') INTO t_mabrouk;

    -----------------------------------
    -- 3. Insert Classes and Schedules
    -- day_of_week mapping: 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
    -----------------------------------

    -- THURSDAY (4)
    INSERT INTO public.classes (name, subject, level_group, teacher_id, room_id, day_of_week, start_time, end_time, schedules) VALUES
    ('هدى - SP', 'هدى', 'SP', t_houda, r_salle1, 4, '09:30', '11:00', '[{"dayOfWeek": 4, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('Mounir - 14h', 'Mounir', '14h', t_mounir, r_salle2, 4, '14:00', '15:30', '[{"dayOfWeek": 4, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('لقمان - Starter', 'لقمان', 'Starter', t_lokman, r_salle2, 4, '15:30', '17:00', '[{"dayOfWeek": 4, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('حورية - Let''s go grp 2', 'حورية', 'Let''s go grp 2', t_houria, r_salle2, 4, '17:00', '18:30', '[{"dayOfWeek": 4, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('روميساء - A2 grp 3', 'روميساء', 'A2 grp 3', t_roumaissa, r_salle2, 4, '18:30', '20:00', '[{"dayOfWeek": 4, "startTime": "18:30", "endTime": "20:00"}]'::jsonb),
    ('إيناس - Starter', 'إيناس', 'Starter', t_ines, r_salle3, 4, '15:30', '17:00', '[{"dayOfWeek": 4, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('إسلام - TCF', 'إسلام', 'TCF', t_islam, r_salle3, 4, '17:00', '18:30', '[{"dayOfWeek": 4, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('ياسمين - A4', 'ياسمين', 'A4', t_yasmine, r_salle3, 4, '18:30', '20:00', '[{"dayOfWeek": 4, "startTime": "18:30", "endTime": "20:00"}]'::jsonb),
    ('أيوب - grp 3 Pre pe..', 'أيوب', 'grp 3', t_ayoub, r_salle4, 4, '15:30', '17:00', '[{"dayOfWeek": 4, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('أيوب - Let''s go 1 grp 1', 'أيوب', 'Let''s go 1 grp 1', t_ayoub, r_salle4, 4, '17:00', '18:30', '[{"dayOfWeek": 4, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('أيوب - Let''s go 2', 'أيوب', 'Let''s go 2', t_ayoub, r_salle4, 4, '18:30', '20:00', '[{"dayOfWeek": 4, "startTime": "18:30", "endTime": "20:00"}]'::jsonb),
    ('ماهر - 12:30', 'ماهر', '12:30', t_maher, r_salle5, 4, '12:30', '14:00', '[{"dayOfWeek": 4, "startTime": "12:30", "endTime": "14:00"}]'::jsonb),
    ('زكرياء - CEM 4', 'زكرياء', 'CEM 4', t_zakaria, r_salle5, 4, '15:30', '17:00', '[{"dayOfWeek": 4, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('نور - grp 2', 'نور', 'grp 2', t_nour, r_salle5, 4, '17:00', '18:30', '[{"dayOfWeek": 4, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('شيماء - A2 grp 2', 'شيماء', 'A2 grp 2', t_chaima, r_salle5, 4, '18:30', '20:00', '[{"dayOfWeek": 4, "startTime": "18:30", "endTime": "20:00"}]'::jsonb),
    ('ياسين - ESP', 'ياسين', 'ESP', t_yassin, r_salle6, 4, '14:00', '15:30', '[{"dayOfWeek": 4, "startTime": "14:00", "endTime": "15:30"}]'::jsonb);

    -- FRIDAY (5)
    INSERT INTO public.classes (name, subject, level_group, teacher_id, room_id, day_of_week, start_time, end_time, schedules) VALUES
    ('خلود - Let''s go 2 Kids', 'خلود', 'Let''s go 2 Kids', t_khouloud, r_salle1, 5, '08:00', '09:30', '[{"dayOfWeek": 5, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('خلود - Let''s go 1 Kids', 'خلود', 'Let''s go 1 Kids', t_khouloud, r_salle1, 5, '09:30', '11:00', '[{"dayOfWeek": 5, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('أبرار - Pre Pa', 'أبرار', 'Pre Pa', t_abrar, r_salle2, 5, '08:00', '09:30', '[{"dayOfWeek": 5, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('أبرار - grp 1 Vit A', 'أبرار', 'grp 1 Vit A', t_abrar, r_salle2, 5, '09:30', '11:00', '[{"dayOfWeek": 5, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('مريم - Let''s go 1 grp 4', 'مريم', 'Let''s go 1 grp 4', t_meriem, r_salle2, 5, '14:00', '15:30', '[{"dayOfWeek": 5, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('روميساء - Let''s go 1 grp 2', 'روميساء', 'Let''s go 1 grp 2', t_roumaissa, r_salle2, 5, '15:30', '17:00', '[{"dayOfWeek": 5, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('ياسين - Decibel 3', 'ياسين', 'Decibel 3', t_yassin, r_salle2, 5, '17:00', '18:30', '[{"dayOfWeek": 5, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('إيمان - A1', 'إيمان', 'A1', t_imane, r_salle3, 5, '08:00', '09:30', '[{"dayOfWeek": 5, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('إيمان - A2', 'إيمان', 'A2', t_imane, r_salle3, 5, '09:30', '11:00', '[{"dayOfWeek": 5, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('شيماء - grp 4', 'شيماء', 'grp 4', t_chaima, r_salle3, 5, '14:00', '15:30', '[{"dayOfWeek": 5, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('شيماء - A1 CEM', 'شيماء', 'A1 CEM', t_chaima, r_salle3, 5, '15:30', '17:00', '[{"dayOfWeek": 5, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('لقمان - Starter', 'لقمان', 'Starter', t_lokman, r_salle4, 5, '08:00', '09:30', '[{"dayOfWeek": 5, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('مريم - Let''s go 2 grp 1', 'مريم', 'Let''s go 2 grp 1', t_meriem, r_salle4, 5, '09:30', '11:00', '[{"dayOfWeek": 5, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('مريم - Let''s go 1', 'مريم', 'Let''s go 1', t_meriem, r_salle4, 5, '14:00', '15:30', '[{"dayOfWeek": 5, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('هند - A1', 'هند', 'A1', t_hind, r_salle4, 5, '15:30', '17:00', '[{"dayOfWeek": 5, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('نور - grp 3', 'نور', 'grp 3', t_nour, r_salle4, 5, '17:00', '18:30', '[{"dayOfWeek": 5, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('غيث - 2 Moy', 'غيث', '2 Moy', t_ghaith, r_salle5, 5, '09:30', '11:00', '[{"dayOfWeek": 5, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('غيث - 4 Moy', 'غيث', '4 Moy', t_ghaith, r_salle5, 5, '14:00', '15:30', '[{"dayOfWeek": 5, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('ياسين - Decibel 4', 'ياسين', 'Decibel 4', t_yassin, r_salle5, 5, '15:30', '17:00', '[{"dayOfWeek": 5, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('أميرة - A1', 'أميرة', 'A1', t_amira, r_salle5, 5, '17:00', '18:30', '[{"dayOfWeek": 5, "startTime": "17:00", "endTime": "18:30"}]'::jsonb);

    -- SATURDAY (6)
    INSERT INTO public.classes (name, subject, level_group, teacher_id, room_id, day_of_week, start_time, end_time, schedules) VALUES
    ('ياسمين - Decibel 3', 'ياسمين', 'Decibel 3', t_yasmine, r_salle1, 6, '08:00', '09:30', '[{"dayOfWeek": 6, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('إسلام - grp 1', 'إسلام', 'grp 1', t_islam, r_salle1, 6, '09:30', '11:00', '[{"dayOfWeek": 6, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('خديجة - Pre A1', 'خديجة', 'Pre A1', t_khadija, r_salle1, 6, '11:00', '12:30', '[{"dayOfWeek": 6, "startTime": "11:00", "endTime": "12:30"}]'::jsonb),
    ('خلود - Kids', 'خلود', 'Kids', t_khouloud, r_salle1, 6, '14:00', '15:30', '[{"dayOfWeek": 6, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('مريم - Let''s go 1', 'مريم', 'Let''s go 1', t_meriem, r_salle1, 6, '15:30', '17:00', '[{"dayOfWeek": 6, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('لقمان - Let''s go 1', 'لقمان', 'Let''s go 1', t_lokman, r_salle1, 6, '17:00', '18:30', '[{"dayOfWeek": 6, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('أبرار - Pre pa', 'أبرار', 'Pre pa', t_abrar, r_salle2, 6, '08:00', '09:30', '[{"dayOfWeek": 6, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('أبرار - Vit A', 'أبرار', 'Vit A', t_abrar, r_salle2, 6, '09:30', '11:00', '[{"dayOfWeek": 6, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('روميساء - grp 3 Let''s go 1', 'روميساء', 'grp 3 Let''s go 1', t_roumaissa, r_salle2, 6, '14:00', '15:30', '[{"dayOfWeek": 6, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('روميساء - grp 1 Let''s go 2', 'روميساء', 'grp 1 Let''s go 2', t_roumaissa, r_salle2, 6, '15:30', '17:00', '[{"dayOfWeek": 6, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('روميساء - grp 2 Let''s go 2', 'روميساء', 'grp 2 Let''s go 2', t_roumaissa, r_salle2, 6, '17:00', '18:30', '[{"dayOfWeek": 6, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('إيمان - A2', 'إيمان', 'A2', t_imane, r_salle3, 6, '08:00', '09:30', '[{"dayOfWeek": 6, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('إيمان - A1', 'إيمان', 'A1', t_imane, r_salle3, 6, '09:30', '11:00', '[{"dayOfWeek": 6, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('أيوب - 14:00', 'أيوب', '14:00', t_ayoub, r_salle3, 6, '14:00', '15:30', '[{"dayOfWeek": 6, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('مريم - Let''s go 2', 'مريم', 'Let''s go 2', t_meriem, r_salle3, 6, '15:30', '17:00', '[{"dayOfWeek": 6, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('مريم - grp 2 Let''s go 1', 'مريم', 'grp 2 Let''s go 1', t_meriem, r_salle3, 6, '17:00', '18:30', '[{"dayOfWeek": 6, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('شيماء - grp 2 Let''s go 3', 'شيماء', 'grp 2 Let''s go 3', t_chaima, r_salle4, 6, '08:00', '09:30', '[{"dayOfWeek": 6, "startTime": "08:00", "endTime": "09:30"}]'::jsonb),
    ('شيماء - CEM', 'شيماء', 'CEM', t_chaima, r_salle4, 6, '09:30', '11:00', '[{"dayOfWeek": 6, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('يسرى - grp 1 Let''s go 1', 'يسرى', 'grp 1 Let''s go 1', t_yousra, r_salle4, 6, '14:00', '15:30', '[{"dayOfWeek": 6, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('خلود - Let''s go 2', 'خلود', 'Let''s go 2', t_khouloud, r_salle4, 6, '15:30', '17:00', '[{"dayOfWeek": 6, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('هند - Vit 2', 'هند', 'Vit 2', t_hind, r_salle4, 6, '17:00', '18:30', '[{"dayOfWeek": 6, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('خلود - Let''s go 2 CEM', 'خلود', 'Let''s go 2 CEM', t_khouloud, r_salle5, 6, '09:30', '11:00', '[{"dayOfWeek": 6, "startTime": "09:30", "endTime": "11:00"}]'::jsonb),
    ('ياسين - Imogine II', 'ياسين', 'Imogine II', t_yassin, r_salle5, 6, '14:00', '15:30', '[{"dayOfWeek": 6, "startTime": "14:00", "endTime": "15:30"}]'::jsonb),
    ('ياسين - Decibel 4', 'ياسين', 'Decibel 4', t_yassin, r_salle5, 6, '17:00', '18:30', '[{"dayOfWeek": 6, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('هند - 5 pre', 'هند', '5 pre', t_hind, r_salle6, 6, '15:30', '17:00', '[{"dayOfWeek": 6, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('YASSIN - 17:00', 'YASSIN', '17:00', t_yassin, r_salle6, 6, '17:00', '18:30', '[{"dayOfWeek": 6, "startTime": "17:00", "endTime": "18:30"}]'::jsonb);

    -- WEDNESDAY (3)
    INSERT INTO public.classes (name, subject, level_group, teacher_id, room_id, day_of_week, start_time, end_time, schedules) VALUES
    ('أميرة - Let''s go 1', 'أميرة', 'Let''s go 1', t_amira, r_salle1, 3, '17:00', '18:30', '[{"dayOfWeek": 3, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('إسلام - A2 C2', 'إسلام', 'A2 C2', t_islam, r_salle2, 3, '17:00', '18:30', '[{"dayOfWeek": 3, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('ياسمين - A1', 'ياسمين', 'A1', t_yasmine, r_salle3, 3, '17:00', '18:30', '[{"dayOfWeek": 3, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('ياسمين - grp n', 'ياسمين', 'grp n', t_yasmine, r_salle3, 3, '18:30', '20:00', '[{"dayOfWeek": 3, "startTime": "18:30", "endTime": "20:00"}]'::jsonb),
    ('مبروك - 15:30', 'مبروك', '15:30', t_mabrouk, r_salle4, 3, '15:30', '17:00', '[{"dayOfWeek": 3, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('نور - grp 2', 'نور', 'grp 2', t_nour, r_salle4, 3, '17:00', '18:30', '[{"dayOfWeek": 3, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('خلود - 15:30', 'خلود', '15:30', t_khouloud, r_salle5, 3, '15:30', '17:00', '[{"dayOfWeek": 3, "startTime": "15:30", "endTime": "17:00"}]'::jsonb),
    ('خلود - 17:00', 'خلود', '17:00', t_khouloud, r_salle5, 3, '17:00', '18:30', '[{"dayOfWeek": 3, "startTime": "17:00", "endTime": "18:30"}]'::jsonb),
    ('YASSIN - 15:30', 'YASSIN', '15:30', t_yassin, r_salle6, 3, '15:30', '17:00', '[{"dayOfWeek": 3, "startTime": "15:30", "endTime": "17:00"}]'::jsonb);

END $$;
