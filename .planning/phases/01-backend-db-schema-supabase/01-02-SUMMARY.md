---
phase: 01-backend-db-schema-supabase
plan: 02
subsystem: database
tags: [postgres, supabase, triggers, automation]

requires:
  - phase: 01-backend-db-schema-supabase
    provides: "PostgreSQL schema definition with 10 tables."
provides:
  - "Automated session burn-down triggers on attendance logs."
  - "Sync triggers for keeping public.users aligned with auth.users."
  - "Teacher payout automated generation logic upon subscription completion."
affects:
  - 01-03-PLAN

tech-stack:
  added: []
  patterns:
    - Auto-burn down of subscription remaining sessions (8 to 0)
    - Syncing metadata between auth and public profiles
    - Guard patterns to prevent deletion of attendance if payouts are already processed

key-files:
  created:
    - supabase/triggers.sql
  modified: []

key-decisions:
  - "Used a BEFORE INSERT trigger on attendance_logs to populate the session_number and subscription_id dynamically to prevent client-side manipulation."
  - "Used an AFTER DELETE trigger on attendance_logs to check the teacher payout state before allowing the logs deletion."

patterns-established:
  - "Automated payout: payout created immediately when subscription hits 0 remaining sessions."
  - "Profile sync: raw metadata mapping on insert/update."

requirements-completed:
  - BACK-07
  - BACK-09
  - BACK-12
  - SECR-02
  - TEAC-03
  - STUD-03

duration: 20min
completed: 2026-05-23
---

# Phase 1 Plan 02: Trigger Functions & Business Logic Summary

**PostgreSQL trigger functions implementing the 8-session subscription burn-down, automated teacher payout generation, user profile synchronization between auth.users and public.users, and safety deletion guard locks.**

## Performance

- **Duration:** 20 min
- **Started:** 2026-05-23T21:25:00Z
- **Completed:** 2026-05-23T21:45:00Z
- **Tasks:** 3 Completed
- **Files modified:** 1

## Accomplishments
- Implemented synchronization triggers to map phone numbers and names from `auth.users` to `public.users` on registration and update.
- Coded the core 8-session decrement/completion and payout generation trigger.
- Added deletion guard that prevents deleting attendance logs if associated payout has been marked as `paid`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Write handle_attendance_insert trigger function** - `e543e92` (feat)
2. **Task 2: Write handle_attendance_delete trigger function** - `e543e92` (feat)
3. **Task 3: Attach triggers to tables** - `e543e92` (feat)

## Files Created/Modified
- `supabase/triggers.sql` - Auth profile sync and attendance log state machine triggers.

## Decisions Made
- Handled profile sync updates so that updating full name or phone number in Supabase auth is reflected downstream.
- Built a security guard raising exceptions to rollback transactions during invalid attendance deletions.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None.

## Next Phase Readiness
- Database triggers and automation are complete. Wave 3 (Plan 01-03 RLS and Seeds) is ready to build.
