# Phase 3: Admin Portal (CRUD) - Context

**Gathered:** 2026-05-23
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase delivers the mobile frontend screens, components, and integration logic for the Admin Portal:
1. **User Management**: Add, edit, list, and deactivate Teacher and Secretary accounts (ADMN-03).
2. **Academic Structure**: Add, edit, and list Subjects (ADMN-04) and Rooms.
3. **Class Management**: CRUD for Classes, assigning teacher, subject, group name (ADMN-05).
4. **Weekly Timetable Builder**: Assign classes to rooms and time slots (ADMN-06) and view the weekly master grid (Rooms × Time Slots matrix) (ADMN-02).
5. **Dashboard Statistics**: Overview of total students, total teachers, weekly attendance, and cash totals (ADMN-01).
6. **Teacher Payouts (Yellow Highlighter)**: View pending payouts, mark as Paid with yellow highlighting toggle (ADMN-07, ADMN-08).

</domain>

<decisions>
## Implementation Decisions

### 1. Layout & Styling Strategy
- **Base UI**: Glassmorphic dark navy card-based layouts following `.planning/UI-SPEC.md` tokens.
- **RTL Support**: Native RTL rendering utilizing the `Cairo` font for Arabic headings and body copy, and `Inter` for numbers/slots.
- **Form Control**: Bottom sheets (`react-native-gesture-handler` + `react-native-reanimated`) for quick create/edit forms.
- **Inputs**: Number fields (for phone/PIN/pricing) must show Arabic placeholders but validate/convert to standard English numerals.

### 2. User & Account Management (ADMN-03)
- **Account Type CRUD**: Create/edit forms for:
  - Teachers: Full Name, Phone, Status (Active/Inactive), Default PIN (6 digits).
  - Secretaries: Full Name, Phone, Status (Active/Inactive), Default PIN (6 digits).
- **Deactivation**: Accounts are never hard-deleted. They are flagged as `is_active = false`.
- **API Call**: Uses the secure `create_user_by_admin` RPC function on Supabase to create accounts without affecting the admin's active session.

### 3. Subject, Class & Room Management (ADMN-04, ADMN-05)
- **Subjects**: Simple list with "Add Subject" modal/bottom-sheet. Fields: Name (e.g. English, French, Mathematics).
- **Rooms**: List with "Add Room" modal. Fields: Room Name/Number (e.g. Salle 1, Salle 2).
- **Classes**: CRUD interface. Fields: Group Name/Level, Subject, Assigned Teacher.

### 4. Timetable Builder & Master Grid (ADMN-02, ADMN-06)
- **Weekly Slots**: Follows the slot system in `ITC.md` (6 days, Saturday to Thursday).
- **Builder UI**: Drag-and-drop or simple picker UI within a BottomSheet to assign:
  - Class, Day (Saturday to Thursday), Time Slot, Room.
- **Master Grid**: Visual matrix where X-axis is Time Slots (08:00 to 20:00) and Y-axis is Rooms (Salle 1 to Salle 6). Active slots are colored Royal Blue, empty slots are Dark Grey.

### 5. Statistics Dashboard (ADMN-01)
- **Metrics Displayed**:
  - Total Active Students
  - Total Active Teachers
  - Weekly Attendance count
  - Daily Cash Register total
  - Monthly Cash Register total
- **Style**: Radial or progress rings showing percentage targets, cards with prominent typography.

### 6. Teacher Payout Yellow Highlighter (ADMN-07, ADMN-08)
- **Listing**: Show all completed student session blocks of 8 sessions that owe payouts.
- **Action**: Switch button/toggle next to each unpaid payout. Hitting the toggle prompts a confirm modal. Hitting confirm updates `teacher_payouts` to mark it as Paid, adds the current timestamp, and styles the row with a glowing yellow border and a gold ribbon badge. Once marked paid, it locks against updates or deletes.

### Claude's Discretion
- Spacing and arrangement of forms inside bottom sheets.
- Exact styling of confirmation modal animations.
- Fallback empty state designs when no rooms/subjects are created.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Core Specifications
- `ITC.md` — Section 1 & 2 detailing class pricing, timetables, rooms, and weekly slots.
- `.planning/PROJECT.md` — Section 4 (Auth and soft-delete specs) and Section 3 (RTL and Cairo font spec).
- `.planning/REQUIREMENTS.md` — ADMN-01 through ADMN-08 requirements.
- `.planning/UI-SPEC.md` — Section 4 "Screen 5: Admin Portal (Dashboard & Master Grid)" and HSL color palette definitions.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `itc-mobile/src/lib/supabase.ts` — Pre-configured Supabase client for all database operations.
- `itc-mobile/src/hooks/useLogout.ts` — Log out hook used in the root layout.
- `itc-mobile/app/(superadmin)/_layout.tsx` — Root Tab layout for the admin screen.

### Integration Points
- `/app/(superadmin)/classes.tsx` -> Subject and class CRUD screens.
- `/app/(superadmin)/timetable.tsx` -> Timetable builder and Master matrix grid.
- `/app/(superadmin)/teachers.tsx` -> User management for teachers and secretaries.
- `/app/(superadmin)/payouts.tsx` -> Payout dashboard with Yellow Highlighter.

</code_context>

<deferred>
## Deferred Ideas
- Offline database syncing of attendance register sheets — deferred to Phase 6.
- Custom bluetooth printer receipt rendering — deferred to post-v1 backlog.

</deferred>

---

*Phase: 03-admin-portal-crud*
*Context gathered: 2026-05-23*
