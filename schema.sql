-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Table (Role-based)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('superadmin', 'secretary', 'teacher', 'student')),
    phone_username TEXT UNIQUE NOT NULL,
    pin_hash TEXT NOT NULL, -- For simple PIN authentication
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Rooms Table (Physical Rooms)
CREATE TABLE rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL -- e.g., 'Salle 1 kids', 'Salle 4 Bleu'
);

-- 3. Subjects Table
CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL -- e.g., 'English', 'French', 'Mathematics'
);

-- 4. Classes (Groups) Table
CREATE TABLE classes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL, -- e.g., 'A1', 'Decibel 4', 'grp 3'
    teacher_id UUID REFERENCES users(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
    room_id UUID REFERENCES rooms(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Timetable Slots Table
CREATE TABLE timetable_slots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    day_of_week TEXT NOT NULL, -- e.g., 'السبت', 'الجمعة'
    start_time TIME NOT NULL, -- e.g., 08:00
    end_time TIME NOT NULL -- e.g., 09:30
);

-- 6. Students (Linking to Classes)
-- Many-to-many relationship: A student can be in multiple classes
CREATE TABLE student_classes (
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    PRIMARY KEY (student_id, class_id)
);

-- 7. Attendance Table (8 Sessions Tracker)
CREATE TABLE attendance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE,
    session_number INT NOT NULL CHECK (session_number BETWEEN 1 AND 8), -- S1 to S8
    date DATE NOT NULL,
    is_present BOOLEAN NOT NULL DEFAULT false,
    teacher_paid_status BOOLEAN NOT NULL DEFAULT false, -- Highlighter mapping (Yellow)
    UNIQUE(student_id, class_id, session_number)
);

-- 8. Payments Ledger Table
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    amount DECIMAL(10, 2) NOT NULL, -- e.g., 2500, 4000
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    processed_by UUID REFERENCES users(id) ON DELETE SET NULL -- Which secretary collected it
);

-- RLS (Row Level Security) Policies - Disabled by default for simplicity during MVP
-- You can enable these later if needed
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Creating simple policies allowing public read/write for MVP
CREATE POLICY "Allow all operations for authenticated users" ON users FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON rooms FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON subjects FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON classes FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON timetable_slots FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON student_classes FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON attendance FOR ALL USING (true);
CREATE POLICY "Allow all operations for authenticated users" ON payments FOR ALL USING (true);
