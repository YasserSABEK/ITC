# Phase 13: Real-Time Sync & Verification - Context

**Gathered:** 2026-05-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Bind the Next.js web application (`itc-web`) and the Expo mobile application (`itc-mobile`) together using Supabase Realtime client-side subscriptions. Ensure that:
1. Student attendance logs captured by teachers on the mobile app immediately update student subscription counts and payment status indicators on the secretary's web dashboards in real-time.
2. Cash subscription payments recorded by the secretary on the web interface instantly update the teacher's mobile roster badges to active green.
3. Establish a robust Sandbox Fire Drill scenario to verify transaction rollback stability, attendance/payment synchronization, and payout triggers under realistic multi-user operations.

</domain>

<decisions>
## Implementation Decisions

### Supabase Realtime Subscriptions (RTSY-01)
- **Teacher Roster Updates (itc-mobile):**
  - Subscribe to real-time changes on the `student_subscriptions` table for students in the active class roster.
  - On receiving an `UPDATE` event, refresh the TanStack Query cache or local state for the student's status badge.
- **Secretary Dashboard Updates (itc-web):**
  - Subscribe to real-time inserts on `attendance_logs` and updates on `student_subscriptions`.
  - Automatically update the inline registers, daily ledger totals, and student directories without manual page refresh.
- **Admin Payouts Sync (itc-web & itc-mobile):**
  - Subscribe to `teacher_payouts` updates to reflect the Yellow Highlighter toggle changes immediately across all devices (admin web workspace, teacher payout list).

### Connection & Channel Stability
- Ensure that clients handle reconnection, subscription loss, and backgrounding events gracefully.
- Fall back to standard query refetching or pull-to-refresh mechanisms if Realtime connection is offline or drops.
- Clean up active subscriptions inside React `useEffect` cleanup hooks to prevent memory leaks and duplicate listeners.

### Sandbox Fire Drill E2E Validation
- Set up a repeatable fire-drill scenario in a sandbox environment that performs the following E2E cycle:
  1. Create a student with 1 remaining session.
  2. Teacher logs student as **present** on mobile.
  3. Verify the secretary's web registry instantly marks student as expired (0 sessions) and shows the Red badge and "Quick Renew" button.
  4. Verify a teacher payout is automatically generated for the completed 8-session block.
  5. Secretary triggers a **Quick Renew** with cash payment of 4000 DA on the web.
  6. Verify the student's session count instantly updates to 8, the status badge turns to green on the teacher's mobile roster, and the payment is added to the secretary's daily ledger.
  7. Admin toggles the **Yellow Highlighter** payout payment on the web.
  8. Verify the payout settles instantly and shows the 8 specific attendance dates.
  9. Teacher performs a **5-second Undo** on attendance on mobile.
  10. Verify that the payout rollback occurs successfully, session count increases, and payouts settle accurately.

### Claude's Discretion
- The exact name of Supabase Realtime channels.
- The use of dynamic client-side caching updates (direct cache mutation vs. calling queryClient.invalidateQueries).
- Choice of standard database row-level subscription filters to limit egress.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Requirements
- `.planning/PROJECT.md` — Project context and business rules
- `.planning/REQUIREMENTS.md` — Traceable requirements (RTSY-01)
- `.planning/ROADMAP.md` — Milestone definitions

### Mobile Client Integration
- `itc-mobile/src/lib/supabase.ts` — Expo Supabase client
- `itc-mobile/app/(teacher)/attendance.tsx` — Mobile class roster view

### Web Client Integration
- `itc-web/src/lib/supabase.ts` — Web browser Supabase client
- `itc-web/src/app/teacher/page.tsx` — Web attendance and roster page
- `itc-web/src/app/admin/page.tsx` — Admin dashboard and recent logs

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- Supabase realtime library is already bundled as part of `@supabase/supabase-js`.
- Client files `itc-web/src/lib/supabase.ts` and `itc-mobile/src/lib/supabase.ts` both expose the unified Supabase client instances which support `.channel()` and `.on()` listeners.

### Established Patterns
- Realtime channel creation:
  ```typescript
  const channel = supabase
    .channel('room-1')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'student_subscriptions' }, payload => {
      console.log('Change received!', payload)
    })
    .subscribe()
  ```
- React cleanup: always return `() => { supabase.removeChannel(channel) }` in standard React lifecycles.

</code_context>

<specifics>
## Specific Ideas

- Filter realtime events by tenant or class ID where applicable to avoid unnecessary network payload on mobile clients.
- Add an indicator showing the active Realtime connection status (Connected / Syncing / Disconnected) to give users feedback on network state.

</specifics>

<deferred>
## Deferred Ideas

- Full offline-first data replication via LocalFirst databases — Deferred to subsequent project versions.

</deferred>

---

*Phase: 13-real-time-sync-verification*
*Context gathered: 2026-05-24*
