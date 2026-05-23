---
title: ITC School Management Mobile App - UI Specification
status: approved
preset: nativewind
created: 2026-05-23
---

# ITC School Management Mobile App — UI/UX Specification

> This document contains the visual, interaction, and copy contract for the React Native (Expo) mobile application. Downstream planner and execution agents must adhere strictly to these guidelines.

---

## 1. Design System & Design Tokens

To achieve a premium, futuristic, and highly accessible user experience for the Algerian context, we use a dark-navy glassmorphic theme paired with deep royal blue and glowing yellow accents.

### Design Tokens

| Property | Value | Rationale |
|----------|-------|-----------|
| Component Stack | React Native + NativeWind (Tailwind CSS) | Ensures rapid styling and code reusability. |
| Icons | Lucide React Native | Modern, consistent vector icons. |
| Primary Font | `Cairo` (Arabic) | Extremely legible, geometric modern Arabic font. |
| Secondary Font | `Inter` (Numbers/Latin text) | High legibility for timetables, slots, and stats. |
| Text Direction | Right-to-Left (RTL) | Native Arabic alignment. |

### Color Palette

All colors are defined using HSL tokens for smooth customization and opacity layering (necessary for glassmorphism).

| Role | HSL Token | Description |
|------|-----------|-------------|
| **Background (60%)** | `hsl(222.2, 84%, 4.9%)` | Dark Navy Black (futuristic space aesthetic). |
| **Card / Surface (30%)** | `hsla(217.2, 32.6%, 17.5%, 0.7)` | Semi-transparent slate-800 for glass cards. |
| **Primary Accent (10%)** | `hsl(217.2, 91.2%, 59.8%)` | Electric Royal Blue (brand identity). |
| **Secondary Accent** | `hsl(47.9, 95.8%, 53.1%)` | Glowing Gold/Yellow (brand secondary, highlighting). |
| **Border Color** | `hsla(217.2, 32.6%, 80.0%, 0.15)` | Subtle border for card borders and separators. |

### Functional / Status Colors

| State | HSL Token | Icon / Label | Algerian Arabic Translation |
|-------|-----------|--------------|-----------------------------|
| **Safe / Paid / Present** | `hsl(142.1, 76.2%, 36.3%)` | ✅ Present / Safe | حاضر / مدفوع |
| **Absent / Unpaid / Alert** | `hsl(346.8, 77.2%, 49.8%)` | ❌ Absent / Reached 8 | غائب / غير مدفوع |
| **Warning (7th Session)** | `hsl(24.6, 95%, 53.1%)` | ⚠️ Alert (Session 7) | الحصة 7 (تنبيه) |
| **Teacher Paid Highlight** | `hsl(54.0, 100.0%, 50.0%)` | 💵 Settled (Yellow Highlight) | تم تسوية المستحقات |

---

## 2. Typography Hierarchy

We utilize the **Cairo** font with proper weights to emphasize important status info and numbers.

| Role | size (pt) | weight | Line Height | Usage |
|------|-----------|--------|-------------|-------|
| **Display** | 28 | Bold (700) | 1.3 | Big session numbers, Auth Keypad display |
| **Heading** | 20 | SemiBold (600) | 1.4 | Page headers, Primary card titles |
| **Body** | 16 | Regular (400) | 1.5 | Student listings, Class levels, Descriptions |
| **Label** | 13 | Medium (500) | 1.4 | Bottom nav tabs, Timestamp details, Status badges |

---

## 3. Spacing Scale

Our spacing system is built on a 4px/8px touch density grid, ensuring optimal hit targets on phone screens.

- **xs** (4px): Inner elements of list items, checkmark alignments.
- **sm** (8px): Gaps between small action buttons, avatar margins.
- **md** (16px): Default padding inside cards, page-level gutter spacing.
- **lg** (24px): Spacer height between unrelated elements, layout segments.
- **xl** (32px): Splash screen logo offsets, keypad gaps.
- **Min Touch Target**: Any clickable item (buttons, icons, checkboxes) must be at least **48x48px** to remain "fat-finger friendly".

---

## 4. Main Screens & Interactive Mockups

### Screen 1: Zero-Friction Authentication (Login)
- **Visuals**: A clean, glowing interface with the ITC logo in gold. No email input. 
- **Layout**:
  - Top: Logo + title: "مدرسة آي تي سي - تسجيل الدخول" (ITC School - Login)
  - Center: Single input showing the typed Phone number (`رقم الهاتف`).
  - Below: Visual 6-digit PIN bubble slots (showing hollow dots filling as keys are pressed).
  - Bottom: Native responsive Custom Keypad (`1` through `9`, `C` (Clear), `0`, `⌫` (Backspace)) with large circular button shapes.
- **Authentication Flow**:
  - Tap digits to enter phone. Tap next.
  - Type 6-digit PIN. Tap "دخول" (Enter).
  - Upon success, the app caches the JWT token locally via Expo SecureStore and directs the user to their designated dashboard.

---

### Screen 2: Secretary Portal (Cashier & Students)
- **Top Bar**: "بوابة السكرتارية" (Secretary Portal) + Daily Inflow total in green: "صندوق اليوم: 32,500 دج" (Today's Box: 32,500 DA).
- **Tab 1: Students Directory (`الطلاب`)**:
  - **Search Bar**: Sticky at the top, allowing instant typing and filter-as-you-type in Arabic.
  - **Student List Cards**: Individual cards with glassmorphic background:
    - Name: `محمد الأمين`
    - Class Badge: `A1 English`
    - Session Status: A circular progress indicator showing `6 / 8 حصص` (6 / 8 sessions). If it hits `8`, the border of the card turns Red with a blinking label: "يجب الدفع" (Payment Required). If `7`, it turns Orange.
  - **Inline Action Button**: A quick-action menu button (three dots) that triggers a bottom sheet drawer:
    - `تسجيل حضور` (Mark Attendance)
    - `تسجيل دفع` (Record Payment)
    - `عرض جدول الحصص` (View Timetable)
- **Tab 2: Record Payment (`تسجيل الدفع`)**:
  - A bottom-drawer pop-up form that inputs:
    - Student: Auto-filled from card.
    - Class selection dropdown.
    - Amount Input: Defaults to `2500 دج` or customizable.
    - Button: "تم استلام المبلغ نقداً" (Received Cash Payment) in green with a large checkmark icon. Clicking this prints a shareable digital receipt.
- **Tab 3: Register Student (`تسجيل طالب جديد`)**:
  - Name, Phone, and Class Assignment.
  - Auto-generates a default PIN code (e.g. `123456`) and shows a WhatsApp share button: "إرسال بيانات الدخول للأب" (Send Login Info to Parent via WhatsApp).

---

### Screen 3: Teacher Portal (Roster & Attendance Matrix)
- **Top Bar**: "بوابة الأساتذة" (Teacher Portal) + Teacher name + Date selection.
- **Dashboard: Today's Classes (`حصص اليوم`)**:
  - Horizontal scroll cards showing class sessions. Example:
    - Card: `08:00 - 09:30` | `Salle 1` | `خلود Let's Go 1`
    - Tapping the card opens the **Attendance Matrix**.
- **Attendance Matrix (ورقة الحضور)**:
  - Header: Class Name, Room, and Session Counter.
  - Roster Table (Arabic RTL):
    - Columns: **S1** through **S8**.
    - Rows: Student Names.
    - Inside each cell:
      - If marked: Shows Green Check (`✅`) or Red Cross (`❌` for Absent).
      - If empty: Shows a blank dashed circle `◌` ready for touch input.
      - **Highlighter Mode**: If the row is paid out by the Admin, the entire row has a glowing yellow border and a gold ribbon badge "تم الدفع للأستاذ" (Teacher Paid).
  - **Touch Behavior**: Tapping a blank cell automatically increments the session, adds a date, and syncs to Supabase.
  - **Undo Guard**: At the bottom of the screen, a temporary toast banner appears: "تم تسجيل الحضور. تراجع؟" (Attendance registered. Undo?) with a 5-second countdown timer. Clicking "تراجع" (Undo) reverts the decrement trigger in the database immediately.

---

### Screen 4: Student Portal (Lesson Credit Roster)
- **Visuals**: Modern, minimalist, dashboard-style card layout.
- **Roster / Core Widget**:
  - Center: A giant radial progress wheel (Gold/Blue gradient) showing:
    - Current status: `5 / 8 حصص` (5 of 8 sessions completed).
    - Status caption: "متبقي 3 حصص قبل تجديد الاشتراك" (3 sessions remaining before subscription renewal).
  - **Credits Alert Banner**: If remaining credits are `0` or `1`, a bright warning banner flashes at the top:
    - "تنبيه: الرجاء تسديد مستحقات الاشتراك للحصة القادمة عند مكتب الاستقبال" (Alert: Please pay your subscription fee for the next session at the front desk).
- **Tab 2: Timetable (`جدول التوقيت`)**:
  - Simple weekly list view showing:
    - Day: `السبت` (Saturday) | Time: `14:00 - 15:30` | Room: `Salle 4` | Teacher: `أستاذ أحمد`.

---

### Screen 5: Admin Portal (Dashboard & Master Grid)
- **Top Bar**: "لوحة تحكم الإدارة" (Admin Control Panel) with total revenue stats.
- **Widget 1: Live Timetable Matrix (الجدول العام)**:
  - Matrix layout with Rooms on the Y-Axis (`Salle 1` to `Salle 6`) and Time Slots on the X-Axis (`08:00` to `20:00`).
  - Cells are colored:
    - Blue: Active Class (shows Class Name + Teacher).
    - Dark Grey: Empty Room.
- **Widget 2: Teacher Payout Drawer (`مستحقات الأساتذة`)**:
  - Lists completed student session-blocks (8 sessions reached) that owe payouts to teachers.
  - Row details: `الاستاذ أحمد` | `القسم: A1` | `الطالب: محمد` | `المستحقات: 1000 دج`.
  - **The Highlighter Action**: Next to each unpaid payout is a switch button with a yellow highlighter icon: `تسوية` (Settle). Hitting this prompts a confirm modal. Once confirmed, the row flashes yellow, triggers the trigger in the DB to mark the payout as Paid, and locks the row from deletion.

---

## 5. Copywriting & Voice (Algerian Arabic)

To match the local Algerian context, we use a friendly, clear, and action-oriented Arabic tone.

| English Meaning | Arabic String | CSS / UI Context |
|-----------------|---------------|------------------|
| "Register Student" | `تسجيل طالب جديد` | Primary button, Header |
| "Record Payment" | `تسجيل الدفع` | CTA button |
| "Present" | `حاضر` | Green badge |
| "Absent" | `غائب` | Red badge |
| "Timetable" | `جدول الحصص` | Nav Tab label |
| "Remaining Sessions" | `الحصص المتبقية` | Card text |
| "Settle Teacher Payout" | `تسوية المستحقات` | Admin highlight button |
| "Search Student..." | `ابحث عن طالب...` | Search input placeholder |
| "No active subscriptions" | `لا يوجد اشتراك نشط. يرجى التجديد.` | Empty state label |
