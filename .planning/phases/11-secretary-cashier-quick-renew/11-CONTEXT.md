# Phase 11: Secretary Cashier & Quick-Renew - Context

**Gathered:** 2026-05-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Upgrade the secretary portal by adding a comprehensive Student Directory with instant search and inline registration (including automated login credential generation), a robust Cash Ledger with statistical totals, and an instant 1-click Quick Renew feature for expired/warning subscriptions. It also adds WhatsApp receipt sharing link generation. 

Real-time sync capabilities (Supabase Realtime) are explicitly out of scope for this phase and deferred to Phase 13.

</domain>

<decisions>
## Implementation Decisions

### 1. Student Directory Page (`/secretary/students`)
- A dedicated page at `/secretary/students/page.tsx` will be created using Cairo Arabic font in RTL mode.
- Features a client-side instant filter input to search students by full name or phone number.
- Displays each student's subjects and level group.
- Color-coded badges for subscription statuses:
  - **Green** (Good: 2–8 sessions remaining)
  - **Yellow** (Warning: 1 session remaining)
  - **Red** (Expired: 0 sessions remaining)
- A **"Quick Renew"** button is displayed directly next to any Expired or Warning subscription. Clicking it launches the New Payment modal with that student and class pre-selected, auto-populating payment parameters.

### 2. Inline Registration & Credential Generation (`SECW-01`)
- Registers new students directly via a modal form on the secretary portal.
- Auto-generates a secure, random 6-digit numeric PIN for the student's authentication.
- Displays a success screen featuring the new student's credentials (Phone & Generated PIN) with a **"Copy credentials to WhatsApp"** button. This allows the secretary to instantly send the login credentials to the parent/student via a single click.

### 3. Daily Cash Ledger & Stats (`SECW-02`, `SECW-03`)
- Cash payment ledger displays today's cash transactions in reverse-chronological order.
- Top bar displays two primary KPI cards:
  - **Daily Inflow Total** (Live sum of today's receipts in DZD/DA).
  - **Monthly Inflow Total** (Sum of current month's receipts in DZD/DA).
- Form submission triggers server action `createStudentSubscription` creating a fresh 8-session block with `'active'` status.
- Page uses standard Next.js revalidation (`revalidatePath`) and state-reloading upon payment confirmation.

### 4. WhatsApp Receipt Share Link (`SECW-04`)
- Each ledger transaction item has a WhatsApp share button.
- Clicking the button generates an encoded link pointing to `https://wa.me/{parent_phone}?text={message}` (falling back to a generic copyable textarea or standard share dialog if the phone number is invalid).
- Standard Arabic receipt template:
  ```text
  وصل استلام دفع - مدرسة ITC 🧾
  -------------------------------
  الطالب: {student_name}
  المادة: {subject} - {level}
  المبلغ المدفوع: {amount} دج
  عدد الحصص: 8 حصص
  التاريخ: {date}
  شكراً لثقتكم بنا! ✨
  ```

### 5. Secretary Timetable Page (`/secretary/timetable`)
- A read-only schedule page at `/secretary/timetable/page.tsx` displays the active timetable.
- Renders the weekly matrix of Room allocations × Time Slots so the secretary can instantly answer student/parent queries.

### Claude's Discretion
- Visual spacing, padding, and subtle animations (e.g., scale transitions, hover glow).
- The exact layout of the read-only timetable matrix (standard grid vs expandable accordions).
- The exact wording and visual icons for the student status indicators.

</decisions>

<canonical_refs>
## Canonical References

### Secretary Portal Requirements
- `.planning/REQUIREMENTS.md` §SECW-01 to SECW-05 — Specific cashier portal requirements.
- `.planning/PROJECT.md` — Core values, business rules, and Algerian Dinar (DA) currency context.

### Database Schema
- `schema.sql` — Target tables `users`, `student_subscriptions`, and `classes`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/components/PaymentsPortal.tsx` — Main cashier page component. It already implements a lot of the dialog forms and stat calculators, but needs styling alignment and refactoring.
- `src/app/actions/payments.ts` — Server actions for handling subscriptions (`createStudentSubscription`), fetching history (`fetchPreviousClasses`), and stats.
- `src/app/actions/students.ts` — Server actions for student lookup and creation (`createStudent`).

### Established Patterns
- Cairo font, dark slate (`slate-950`) styling, and Arabic RTL support.
- Server-side actions with Next.js revalidation.
- Supabase client integration for fetch queries.

### Integration Points
- `/secretary/layout.tsx` — Sidebar navigation connecting `/secretary/payments`, `/secretary/students`, and `/secretary/timetable`.

</code_context>

<specifics>
## Specific Ideas
- The cashier UI should feel extremely premium, matching a "futuristic control desk" aesthetic with smooth neon-glow button hovers and clean glassmorphism.
- The credentials display screen after new student registration is highly sensitive and must be clearly readable, with a one-click copy button.

</specifics>

<deferred>
## Deferred Ideas
- **Supabase Realtime Channel client-side subscriptions** (`RTSY-01`) — Deferred to Phase 13.
- **Online payment gateway (Stripe/Credit Card)** — Explicitly out of scope (cash-only business model).

</deferred>

---

*Phase: 11-secretary-cashier-quick-renew*
*Context gathered: 2026-05-24*
