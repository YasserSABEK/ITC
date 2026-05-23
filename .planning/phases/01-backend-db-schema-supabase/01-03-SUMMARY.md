---
phase: 01-backend-db-schema-supabase
plan: 03
subsystem: database
tags: [postgres, supabase, rls, security, seed]

requires:
  - phase: 01-backend-db-schema-supabase
    provides: "PostgreSQL schema definition with 10 tables."
  - phase: 01-backend-db-schema-supabase
    provides: "Automated session burn-down triggers on attendance logs."
provides:
  - "Row-Level Security (RLS) policies for all 10 tables."
  - "Custom functions for creation of users and active status management."
  - "Comprehensive seed data for superadmin, secretary, teachers, and students."
affects: []

tech-stack:
  added: []
  patterns:
    - Custom claims role extraction via public.get_jwt_role() to prevent recursive loops in policy queries
    - Secure client-side registration of users using a SECURITY DEFINER function
    - Direct generation of seed authenticated user records in auth.users

key-files:
  created:
    - supabase/rls.sql
    - supabase/functions.sql
    - supabase/seed.sql
  modified: []

key-decisions:
  - "Used direct raw JWT claims checking (public.get_jwt_role()) for RLS policies rather than calling query-based helpers, preventing infinite recursion."
  - "Wrote a SECURITY DEFINER Postgres RPC (public.create_new_user) to safely create auth.users records from secretary/admin panels."
  - "Used pgcrypto crypt function to pre-hash PINs to standard bcrypt in the seed file."

patterns-established:
  - "Access control: app_metadata role claims verification."
  - "Seeding strategy: parallel setup of auth.users and matching profile sync."

requirements-completed:
  - ADMN-01
  - ADMN-02
  - ADMN-03
  - ADMN-04
  - SECR-01
  - SECR-03
  - SECR-04
  - SECR-08
  - AUTH-01
  - AUTH-02
  - AUTH-03
  - AUTH-04
  - AUTH-05

duration: 25min
completed: 2026-05-23
---

# Phase 1 Plan 03: RLS Policies & Seed Data Summary

**Security enforcement layer with Row-Level Security policies on all 10 tables, admin creation helper RPCs, and complete seed script containing realistic users, classes, timetables, and mock lessons.**

## Performance

- **Duration:** 25 min
- **Started:** 2026-05-23T21:45:00Z
- **Completed:** 2026-05-23T22:10:00Z
- **Tasks:** 2 Completed
- **Files modified:** 3

## Accomplishments
- Enabled RLS on all tables and locked down write/read actions based on role constraints (superadmin, secretary, teacher, student).
- Wrote `functions.sql` defining `create_new_user` and `set_user_active_status` helper functions running with superuser privileges.
- Wrote a unified `seed.sql` script creating 8 synced auth-to-public users, subjects, rooms, 4 classes, 8 weekly slots, enrollments, subscriptions, and receipts.

## Task Commits

Each task was committed atomically:

1. **Task 1: Write RLS policies** - `6b40d85` (feat)
2. **Task 2: Write seed data script** - `6b40d85` (feat)

## Files Created/Modified
- `supabase/rls.sql` - Role-based security policies.
- `supabase/functions.sql` - RPC helper functions.
- `supabase/seed.sql` - Local database seed script.

## Decisions Made
- Deviated from the literal plan of using `get_user_role()` (database-query helper) to `get_jwt_role()` (JWT-claim helper) because database lookups on the `users` table inside `users` RLS policies creates recursive loops and lock timeouts.

## Deviations from Plan
- **RLS Recursion Fix:** Switched `get_user_role()` to `get_jwt_role()` to prevent Postgres infinite recursion.

## Issues Encountered
- Invalid `DECLARE` block syntax error in initial draft of `seed.sql` was fixed by converting variables into direct inline literals.

## Next Phase Readiness
- Phase 1 database coding is fully complete. Verification of the phase goal is ready to proceed.
