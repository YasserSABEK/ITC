# Phase 13 Research: Real-Time Sync & Verification

**Completed:** 2026-05-24
**Status:** Complete

---

## Standard Stack

- **Supabase Realtime API** (PostgreSQL replication stream mapped to WebSockets via Phoenix channels)
- **@supabase/supabase-js** (unified client package supporting PostgreSQL change listeners, broadcast, and presence)
- **TanStack Query (React Query) v5** (used for server-state caching and invalidation/optimistic updates)
- **React Native NetInfo** (used on mobile to coordinate network reconnects with channel subscription refreshes)

---

## Architecture Patterns

### 1. Database Level: postgres_changes Publication
In Supabase, Postgres changes are captured by a replication slot and broadcast over WebSockets. For any table to stream changes, it must be added to the `supabase_realtime` publication.
- **DDL Execution:**
  ```sql
  -- Add relevant tables to the publication
  ALTER PUBLICATION supabase_realtime ADD TABLE student_subscriptions, attendance_logs, teacher_payouts;
  ```
- **Replica Identity:** For `UPDATE` and `DELETE` events to include the full old row instead of just the primary key, we set the replica identity to `FULL`:
  ```sql
  ALTER TABLE student_subscriptions REPLICA IDENTITY FULL;
  ALTER TABLE teacher_payouts REPLICA IDENTITY FULL;
  ```

### 2. Client Subscription Lifecycle in React
A robust client-side Realtime connection requires proper subscription creation and removal to avoid socket leaks and stale states.
- **Hook Pattern:** Wrap the subscription inside a React `useEffect` hook. Always unsubscribe on component unmount:
  ```typescript
  useEffect(() => {
    const channel = supabase
      .channel('attendance_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'student_subscriptions'
      }, (payload) => {
        // Mutate local state or invalidate query cache
        queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  ```

### 3. Coordinated Web & Mobile Data Flow
To satisfy the E2E verification requirements:
- **Mobile to Web:** When attendance is marked as present on mobile (`attendance_logs` INSERT / `student_subscriptions` UPDATE trigger decrements count), the secretary's web UI (listening to `student_subscriptions` and `attendance_logs`) must instantly show the student count decrement, warnings, and payout changes.
- **Web to Mobile:** When a subscription is renewed on the web (`student_subscriptions` UPDATE increments remaining count), the teacher's mobile roster (listening to `student_subscriptions`) must immediately turn the badge green and reset the warning badge.

---

## Don't Hand-Roll

- **Don't Hand-Roll Socket Reconnection Loops:** The Supabase client automatically handles reconnection backoffs when a socket disconnects. Rely on the client library's built-in state machine.
- **Don't Mutate Complex State Directly from Payload:** Instead of manual, complex client-side state rebuilding from the Realtime payload (which is prone to race conditions), use the payload as a trigger to **invalidate TanStack Query keys**. This forces a clean refetch and ensures consistency with DB state.

---

## Common Pitfalls

- **Missing Publication Configuration:** Trying to listen to Postgres changes on a table that hasn't been added to the `supabase_realtime` publication will fail silently. Ensure the migration runs first.
- **Duplicate Channel Registrations:** Re-running `useEffect` without cleanups will spawn duplicate socket connections, multiplying egress costs and causing multiple duplicate query refreshes.
- **Token Expiry on Standby:** If an app is backgrounded on iOS/Android for a long time, the JWT expires. Realtime channels must be re-authorized or re-created when the app is foregrounded and the session is refreshed.

---

## Code Examples

### 1. Web Roster Subscription Hook (`itc-web/src/hooks/useRealtimeRoster.ts`)
```typescript
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/utils/supabase/client';

export function useRealtimeRoster(classId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!classId) return;

    const channel = supabase
      .channel(`roster-class-${classId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_subscriptions',
          filter: `class_id=eq.${classId}`
        },
        () => {
          // Refetch students and subscriptions for this class
          queryClient.invalidateQueries({ queryKey: ['roster', classId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [classId, queryClient]);
}
```

### 2. DDL Migration (`supabase/migrations/enable_realtime.sql`)
```sql
-- Enable Realtime on the publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END $$;

-- Enable replica identity full for complete payload updates
ALTER TABLE public.student_subscriptions REPLICA IDENTITY FULL;
ALTER TABLE public.attendance_logs REPLICA IDENTITY FULL;
ALTER TABLE public.teacher_payouts REPLICA IDENTITY FULL;

-- Add tables to the publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.student_subscriptions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.teacher_payouts;
```

---

## Validation Architecture

To automate testing and verify compliance, we will implement a sandbox script (`itc-web/src/__tests__/realtime-fire-drill.test.ts`) that runs a programmatic E2E cycle:
1. Seed dummy student, subject, class, and teacher.
2. Initialize and subscribe to the real-time channels using a secondary client instance.
3. Simulate attendance insert → assert WebSocket event payload received with correct student ID and status.
4. Verify student subscription decrements to 0.
5. Simulate payment insert → assert WebSocket event payload received showing subscription reset to 8.
6. Clean up seed data.

---
*Phase: 13-real-time-sync-verification*
*Research completed: 2026-05-24*
