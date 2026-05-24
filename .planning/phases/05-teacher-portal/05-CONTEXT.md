---
phase: "05"
name: "teacher-portal"
created: 2026-05-23
updated: 2026-05-24
---

# Phase 5: teacher-portal — Context (Revised)

This context document integrates all architectural consensus points from the Cross-AI plans review (Gemini, Claude, Codex) to build a secure, highly performant, and resilient teacher portal.

## Decisions

### 1. Timetable and Classes View (`myclasses.tsx`)
- **Query Scoping & Privacy (RLS Enforcement)**:
  All read queries must be strictly scoped to the authenticated teacher's ID retrieved from the active session hook to prevent any cross-teacher data leakage:
  ```sql
  SELECT classes.*, subjects.name as subject_name
  FROM public.classes
  LEFT JOIN public.subjects ON classes.subject_id = subjects.id
  WHERE classes.teacher_id = :teacher_id AND classes.is_active = true;
  ```
- **Weekly Timetable Slots Mapping**:
  Timetable slots are fetched per-slot and include room names directly from the schedule table, resolving the ambiguity of a single "room" per class:
  ```sql
  SELECT ts.*, r.name as room_name, c.name as class_name
  FROM public.timetable_slots ts
  JOIN public.rooms r ON ts.room_id = r.id
  JOIN public.classes c ON ts.class_id = c.id
  WHERE c.teacher_id = :teacher_id
  ORDER BY ts.day_of_week ASC, ts.start_time ASC;
  ```
  - Days are mapped as integers `0` (Saturday) to `6` (Friday) as defined in the database schema.
- **RTL & Arabic Formatting**:
  - Days of the week are fully localized into Arabic (السبت, الأحد, الإثنين, الثلاثاء, الأربعاء, الخميس, الجمعة).
  - Time slots format logically in Arabic (e.g. `08:00 - 09:30`).
- **Interactive UI**:
  - Toggles between "أفواجي" (Assigned Classes List) and "جدول التوقيت" (Weekly Timetable Grid).
  - Includes a pull-to-refresh (`RefreshControl`) to reload classes in real-time.
  - Tapping a class card redirects the teacher to the `attendance.tsx` screen, passing the `classId` parameter via Expo Router search params.

### 2. Server-Side Assembled Roster (`attendance.tsx`)
- **No Client-Side Merging**:
  Instead of multiple fragmented REST queries merged client-side, the roster fetching is delegated to a performant database RPC `get_class_roster(class_id)`.
  ```typescript
  // Single query payload
  const { data: roster, error } = await supabaseClient.rpc('get_class_roster', {
    p_class_id: classId
  });
  ```
- **RPC Data Contract**:
  The function returns rows containing:
  - `student_id` (UUID)
  - `student_name` (Text)
  - `student_phone` (Text)
  - `subscription_id` (UUID - NULL if no active subscription)
  - `sessions_remaining` (INT - NULL if no active subscription)
  - `subscription_status` (Text - NULL or 'active')
  - `attendance_logs` (JSONB - Array of log objects `{ id: UUID, session_number: INT, date: Date, is_present: Boolean }` pre-sorted by session number).
- **Active vs. Depleted Subscription Styling**:
  - **Active Subscriptions**: Displays the S1-S8 attendance grid and calculates remaining sessions (e.g. `5/8`).
  - **Payment Required ("يجب الدفع") Badge**: If `subscription_id` is NULL or `sessions_remaining` is 0, a prominent red status badge is displayed. Marking attendance is disabled, and the grid is overlaid with an instructional warning card (TEAC-06).

### 3. S1-S8 Attendance Matrix & Logical Session Semantics
- **The S1-S8 Grid States**:
  The grid renders the progress of the *current active subscription block* using the logged `session_number` (1 to 8):
  - **Present (حاضر)**: Solid orange/emerald green circle with white checkmark and the calendar date small underneath.
  - **Absent (غائب)**: Solid crimson red circle with white cross (`X`) and the calendar date small underneath.
  - **Next Action (الحصة القادمة)**: Pulsing dashed border with a plus icon. Tapping this triggers the attendance marking drawer.
  - **Future Slots (مغلق)**: Subtle muted gray circle with a lock icon.
- **The "Next Action" Indexing Algorithm**:
  To ensure robustness when attendance logs are sparse, the next unmarked session index is computed explicitly by parsing existing session numbers:
  ```typescript
  const nextSessionIndex = logs.length > 0 
    ? Math.max(...logs.map(l => l.session_number)) + 1 
    : 1;
  ```
- **Marking Behavior & Payout Link**:
  - Marking a student as present or absent decrements their remaining subscription sessions.
  - **Absent Policy Clarity**: The system displays a clear warning note in Arabic: `"التسجيل كغائب يخصم حصة من الاشتراك"` (Marking absent consumes a session from the subscription) so teachers are fully aligned with the school policy.

### 4. High-Performance Optimistic UI & Safety Locks
- **TanStack Query Optimistic Updates**:
  In a fast classroom environment, waiting for database round-trips for each student causes sluggishness. The portal implements TanStack Query `onMutate` cache updates:
  - Tapping a mark immediately updates the local S1-S8 grid cache state.
  - The student card is visually locked (showing a micro-spinner) while the mutation runs to prevent duplicate taps.
  - If the database mutation fails, the cache rolls back instantly and shows a localized Arabic error alert.
- **Duplicate Marking Protection**:
  Duplicate insertions are blocked at two levels:
  - *Database Level*: Unique constraint `uq_attendance_session` blocks duplicate logs for the same `(student_id, class_id, subscription_id, session_number)`.
  - *RPC Level*: The custom `mark_student_attendance` RPC checks if a log already exists for this student, class, and date, throwing exception code `ITC03` (`attendance_already_recorded`) if duplicate marking is attempted on the same day.

### 5. Server-Side Verified Undo & The Floating Toast
- **Server-Side Undo RPC (`undo_student_attendance`)**:
  Deletions are validated server-side to prevent unauthorized changes:
  - Validates that the requesting teacher is the owner of the log (`marked_by === auth.uid()`).
  - Automatically restores subscription sessions and deletes the pending teacher payout.
  - Blocks deletion via PostgreSQL triggers if the payout has already been paid (`status = 'paid'`), returning exception `ITC02` / `ITC05`.
- **Decoupled Undo Capability**:
  The 5-second undo toast is purely a client-side UX convenience. The teacher's actual ability to undo/revert attendance is *decoupled* from this toast:
  - Tapping *any* marked slot in the S1-S8 grid at any time (as long as its payout status remains `'pending'`) triggers an undo mutation after a standard confirmation dialog.
- **Robust Toast Timer Lifecycle**:
  - The toast includes a floating Glassmorphic style with a counting-down progress bar.
  - The `setTimeout` is managed via an active React ref and is properly cleared on component unmount to prevent memory leaks or crashes.

### 6. Standardized Trigger Exception Parsing
To avoid brittle string matching, standard error codes are mapped in the client:
- `ITC03` / `attendance_already_recorded` $\rightarrow$ "لقد تم تسجيل الحضور لهذا الطالب اليوم بالفعل." (Attendance has already been recorded for this student today.)
- `ITC04` / `attendance_log_not_found` $\rightarrow$ "لم يتم العثور على سجل الغياب المحدد." (Specific attendance log not found.)
- `ITC05` / `not_authorized_to_undo` $\rightarrow$ "غير مسموح لك بالتراجع عن تسجيل غياب أستاذ آخر." (Not authorized to undo another teacher's log.)
- PostgREST triggers throwing database payouts error $\rightarrow$ "لا يمكن التراجع عن تسجيل الغياب. لقد تم صرف مستحقات هذه الحصة بالفعل للأستاذ." (Cannot undo attendance. Payouts for this session have already been settled.)

### 7. Offline Resilience
- Prior to triggering mutations, the application queries NetInfo (`@react-native-community/netinfo`).
- If offline:
  - Prevents the mutation from executing.
  - Displays a persistent glassmorphic offline warning banner: `"أنت غير متصل بالإنترنت. يرجى الاتصال لتسجيل الغياب."` (You are offline. Please connect to record attendance.)
  - Keeps the S1-S8 grid active in read-only mode to prevent teachers from assuming logs were saved.

### 8. Server-Side Payout Aggregation (`profile.tsx`)
- Instead of downloading hundreds of payout rows and looping client-side, the profile fetches aggregated numbers using a secure STABLE database RPC `get_teacher_payout_summary(teacher_id)`.
- Scopes the payouts list strictly to `teacher_id = auth.uid()` via direct queries, keeping student names, classes, and transaction history fully private.
- The UI features large touch targets (minimum 48×48px) and Egypt/Algiers localized terminology.
