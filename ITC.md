# نظام إدارة مدرسة آي تي سي (ITC School Management System)

## 1. UX Research & Design for the Algerian Context (Low-Literacy & Mobile-First)

To make the system highly convenient and easy for the target demographic in
Algeria (including those who may struggle with complex tech or literacy):

1. **Mobile-First & App-like Feel**:
   - 100% of the UI will be designed for phone screens.
   - Large touch targets (fat-finger friendly) and a bottom navigation bar for
     easy one-handed use.
2. **Visual & Icon-Heavy Communication**:
   - Rely heavily on universally understood icons rather than text.
   - Examples: 💵 for Payments, 📅 for Timetables, ✅/❌ for Attendance.
3. **Color-Coded Statuses & Brand Identity**:
   - **Primary Brand Colors**: Deep Blue (اللون الأساسي) and Yellow/Gold (اللون
     الثانوي) reflecting the school logo. UI elements like headers, primary
     buttons, and active tabs will use these brand colors to ensure a
     professional and familiar look.
   - **Design Aesthetic (Futuristic & Premium):** The UI will rely heavily on a
     futuristic, card-based layout. Instead of boring tables, elements will be
     grouped into modern cards with smooth rounded corners, soft shadows, and
     perhaps subtle glassmorphism effects for a premium feel.
   - **Status Colors**:
     - **Green**: Safe / Paid / Present.
     - **Red**: Alert / Unpaid (Reached 8 sessions) / Absent.
     - **Orange**: Warning (Session 7 approaching).
4. **Strict Right-to-Left (RTL) Arabic**:
   - No French or English interface elements. Use clear, simple Algerian Arabic
     dialect terms or very standard, easy-to-understand MSA (Fusha).
   - Use highly legible Arabic fonts (e.g., Cairo or Tajawal).
5. **Zero-Friction Authentication**:
   - Complex emails and passwords are a barrier. Consider using simple Phone
     Numbers + PIN/Password or predefined simple usernames.
6. **No "Cart" or "Checkout"**:
   - Since there are no credit cards, the payment screen simply tracks _manual_
     cash handovers. A button that says "تم الدفع" (Paid) for the secretary to
     click is all that is needed.
7. **Social Sharing**:
   - Generate simple text or image receipts/reminders that the secretary can
8. **Mobile-First & App-like Feel**:
   - 100% of the UI will be designed for phone screens.
   - Large touch targets (fat-finger friendly) and a bottom navigation bar for
     easy one-handed use.
9. **Visual & Icon-Heavy Communication**:
   - Rely heavily on universally understood icons rather than text.
   - Examples: 💵 for Payments, 📅 for Timetables, ✅/❌ for Attendance.
10. **Color-Coded Statuses & Brand Identity**:
    - **Primary Brand Colors**: Deep Blue (اللون الأساسي) and Yellow/Gold (اللون
      الثانوي) reflecting the school logo. UI elements like headers, primary
      buttons, and active tabs will use these brand colors to ensure a
      professional and familiar look.
    - **Design Aesthetic (Futuristic & Premium):** The UI will rely heavily on a
      futuristic, card-based layout. Instead of boring tables, elements will be
      grouped into modern cards with smooth rounded corners, soft shadows, and
      perhaps subtle glassmorphism effects for a premium feel.
    - **Status Colors**:
      - **Green**: Safe / Paid / Present.
      - **Red**: Alert / Unpaid (Reached 8 sessions) / Absent.
      - **Orange**: Warning (Session 7 approaching).
11. **Strict Right-to-Left (RTL) Arabic**:
    - No French or English interface elements. Use clear, simple Algerian Arabic
      dialect terms or very standard, easy-to-understand MSA (Fusha).
    - Use highly legible Arabic fonts (e.g., Cairo or Tajawal).
12. **Zero-Friction Authentication**:
    - Complex emails and passwords are a barrier. Consider using simple Phone
      Numbers + PIN/Password or predefined simple usernames.
13. **No "Cart" or "Checkout"**:
    - Since there are no credit cards, the payment screen simply tracks _manual_
      cash handovers. A button that says "تم الدفع" (Paid) for the secretary to
      click is all that is needed.
14. **Social Sharing**:
    - Generate simple text or image receipts/reminders that the secretary can
      send to parents via WhatsApp (ubiquitous in Algeria) with one click.

---

## 2. User Profiles & Permissions

### المدير/ة (Super Admin)

**Profile:** Needs full control and an eagle-eye view of the school's health.

- **Capabilities:**
  - View overall school statistics (total active students, revenue/payments
    collected).
  - Add, edit, or remove staff members (Secretary, Teachers).
  - Manage the master Timetable (جدول التوقيت), matching the physical 1.5-hour
    slot structure (e.g., 08:00-09:30) and Room assignments (e.g., Salle 1
    "kids").
  - **Teacher Payment Tracking (The Highlighter Method):** Track which
    students/sessions have been paid out to the teacher. Apply a digital "Yellow
    Highlight" over completed and validated rows to mark the teacher as
    financially settled for that record.

### السكرتير/ة (Secretary)

**Profile:** The operational heart of the school. Deals with parents, collects
cash, and registers students. Uses the mobile phone mostly.

- **Capabilities:**
  - Register new students and assign them to classes/teachers.
  - Collect payments: Create ledger entries capturing Date, Subject (Eng, Fr,
    Math), Amount (e.g., 2500), and Student Name.
  - View the "Session Counter" for every student and highlight those reaching
    session 8.
  - View daily master timetable to know who is teaching in which room.

### الأستاذ/ة (Teacher)

**Profile:** Busy, relies strictly on their mobile phone, needs to do
administrative tasks in seconds.

- **Capabilities:**
  - View their personal daily timetable (Time slot & Room assignment).
  - **Core Action:** Open the Electronic Attendance Sheet (ورقة الغياب
    الإلكترونية). This must mirror the physical sheet: exactly 8 session columns
    (S1-S8), allowing them to check ✅ (present) or "abs" (absent) per date.
  - Marking a student present automatically increments their session counter for
    billing.

### الطالب / الولي (Student / Parent)

**Profile:** Needs transparency on their status without complex logins.

- **Capabilities:**
  - View their current session count (e.g., "أنت في الحصة رقم 5 من أصل 8" - You
    are in session 5 of 8).
  - Check if they owe money (Payment Status).
  - View their class timetable.

---

## 3. Transitioning Physical Sheets to Digital Models

Based on the provided physical ledgers and timetables, our UI and Database must
strictly mirror these real-world formats to ensure zero friction for the staff:

### A. Timetable (جدول التوقيت)

The physical timetable uses a **Room vs. Time Slot** matrix.

- **Time Slots (1.5 hours each):**
  - 08:00 - 09:30 | 09:30 - 11:00 | 11:00 - 12:30 | 12:30 - 14:00
  - 14:00 - 15:30 | 15:30 - 17:00 | 17:00 - 18:30 | 18:30 - 20:00
- **Rooms (القاعات):**
  - Salle 1 "Kids" | Salle 2 "Petit" | Salle 3 "Longue" | Salle 4 "Bleu" | Salle
    5 "Bureau" | Salle 6 "VIP"
- **Cell Data:** Each cell simply lists the _Teacher Name_ and the _Class
  Level/Group_ (e.g., "خلود Let's Go 1 Kids", "إيمان A1").
- **Digital UX:** We will build a unified grid view where the Secretary and
  Super Admin can click any cell to assign a Teacher/Class to a specific room
  and time slot.

### B. Payment Ledger (دفتر المدفوعات)

The secretary's ledger tracks daily income in a simple, flat structure.

- **Key Fields:** Date, Type/Subject (e.g., لغة + رياضيات "Language + Math",
  Eng, Fr, كتاب "Book"), Amount (e.g., 2500, 4000, 600), and Student Name.
- **Daily Totals:** The ledger calculates total income per day (e.g., Total:
  34,600).
- **Digital UX:** The Secretary will have a "Daily Cash Terminal" view. They
  select a student, tap the subject/book being paid for, enter the amount, and
  tap "Paid". The system will automatically calculate daily totals.

### C. Attendance Sheet (ورقة الحضور)

Attendance is strictly based on an 8-session cycle.

- **Header Metadata:** Class Name, Month, Class Incharge (Teacher).
- **Session Tracking:** Columns labeled exactly S1 through S8.
- **Row Data:** Dates on the top, Student Names on the side. Ticks (✔️) for
  present, and "abs" for absent. It uses alternating background colors for
  readability.
- **Teacher Payment Status (The Highlighter Method):** In the physical sheet,
  rows are highlighted in bright yellow when the teacher has been paid for that
  student's block.
- **Digital UX:**
  - **For Teachers:** Open their assigned class and see a card list of students.
    They tap ✅ or ❌. The UI visually fills a progress bar showing how many of
    the 8 sessions are complete (e.g., 5/8). Once S8 is completed, the student's
    card turns red (unpaid) to alert the secretary.
  - **For Super Admin:** When reviewing the attendance sheet, the Super Admin
    will have a completely exclusive toggle button ("Mark Teacher as Paid").
    Hitting this will apply a glowing Yellow Highlight state to that student's
    row/card, visually mirroring the physical notebook highlighter and ensuring
    tracking of payouts to staff.

---

## 4. Technology Stack Recommendation

Based on the need for speed, mobile responsiveness, and reliability:

- **Frontend / Interface**: Next.js (React) + TailwindCSS. Excellent for
  building fast, app-like mobile web experiences.
- **Backend / Database**: Supabase. Provides excellent real-time database
  capabilities, PostgreSQL for relational data (Teachers -> Students ->
  Payments), and simple authentication.
- **Hosting**: Vercel (free, extremely fast).

## 5. Next Steps for Implementation

1. Initialize the Next.js project with Tailwind CSS and configure it for full
   RTL Arabic.
2. Setup the Supabase database schema for users, subjects, classes, attendance,
   and payments.
3. Build the core views:
   - Login Screen.
   - Teacher's Attendance Sheet view.
   - Secretary's Payment & Student Management view.
   - Master Timetable view.
