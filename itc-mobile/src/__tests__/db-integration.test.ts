import { createClient } from '@supabase/supabase-js';

// Load environment variables for the test database
const TEST_SUPABASE_URL = process.env.TEST_SUPABASE_URL || 'https://iozwrcoztnkgblvitebz.supabase.co';
const TEST_SUPABASE_SERVICE_ROLE_KEY = process.env.TEST_SUPABASE_SERVICE_ROLE_KEY;
const TEST_SUPABASE_ANON_KEY = process.env.TEST_SUPABASE_ANON_KEY || 'sb_publishable_kGCGehN4se7xgternoF10g_6Ij1xPIZ';

const hasServiceKey = !!TEST_SUPABASE_SERVICE_ROLE_KEY;

// Conditional test run depending on credentials availability
const describeIntegration = hasServiceKey ? describe : describe.skip;

if (!hasServiceKey) {
  console.warn('⚠️ Skipping Supabase direct database integration tests because TEST_SUPABASE_SERVICE_ROLE_KEY is not defined in the environment.');
}

describeIntegration('Supabase Real Database Integration & Business Trigger Validation', () => {
  let adminClient: any;
  let anonClient: any;

  let testTeacherId: string;
  let testClassId: string;
  let testStudentId: string;
  let testSubscriptionId: string;

  beforeAll(async () => {
    adminClient = createClient(TEST_SUPABASE_URL, TEST_SUPABASE_SERVICE_ROLE_KEY!);
    anonClient = createClient(TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY);

    // Create a temporary test teacher
    const { data: teacher, error: teacherErr } = await adminClient
      .from('teachers')
      .insert({
        name: 'أستاذ اختبار دمج',
        phone: '0599999999',
        pin_code: '999999',
        is_active: true
      })
      .select()
      .single();

    if (teacherErr) throw teacherErr;
    testTeacherId = teacher.id;

    // Create a temporary subject and class
    const { data: subject, error: subErr } = await adminClient
      .from('subjects')
      .insert({ name: 'مادة اختبار دمج' })
      .select()
      .single();

    if (subErr) throw subErr;

    const { data: clazz, error: classErr } = await adminClient
      .from('classes')
      .insert({
        name: 'فوج اختبار دمج',
        teacher_id: testTeacherId,
        subject_id: subject.id,
        teacher_pay_per_student: 1500, // 1500 DA per student block
        is_active: true
      })
      .select()
      .single();

    if (classErr) throw classErr;
    testClassId = clazz.id;

    // Create a temporary student
    const { data: student, error: studentErr } = await adminClient
      .from('students')
      .insert({
        name: 'طالب اختبار دمج',
        phone: '0599999998',
        pin_code: '888888',
        is_active: true
      })
      .select()
      .single();

    if (studentErr) throw studentErr;
    testStudentId = student.id;

    // Enroll student in class
    const { error: enrollErr } = await adminClient
      .from('student_classes')
      .insert({
        student_id: testStudentId,
        class_id: testClassId
      });

    if (enrollErr) throw enrollErr;
  });

  afterAll(async () => {
    // Clean up all generated test data (cascade deletes should clean up logs/payouts/subs)
    if (testStudentId) {
      await adminClient.from('students').delete().eq('id', testStudentId);
    }
    if (testClassId) {
      await adminClient.from('classes').delete().eq('id', testClassId);
    }
    if (testTeacherId) {
      await adminClient.from('teachers').delete().eq('id', testTeacherId);
    }
  });

  test('1. Student subscription and payment increments sessions to 8', async () => {
    // Register a new payment to provision the subscription
    const { data: payment, error: payErr } = await adminClient
      .from('payments')
      .insert({
        student_id: testStudentId,
        amount: 3000,
        payment_date: new Date().toISOString().split('T')[0]
      })
      .select()
      .single();

    expect(payErr).toBeNull();
    expect(payment).toBeDefined();

    // Verify a student subscription block of 8 sessions has been provisioned
    const { data: sub, error: subErr } = await adminClient
      .from('student_subscriptions')
      .select('*')
      .eq('student_id', testStudentId)
      .eq('status', 'active')
      .single();

    expect(subErr).toBeNull();
    expect(sub.sessions_remaining).toBe(8);
    testSubscriptionId = sub.id;
  });

  test('2. Attendance insert decrements sessions, completion generates teacher payout', async () => {
    const attendanceIds: string[] = [];

    // Log 8 attendances to completely burn down the subscription
    for (let i = 1; i <= 8; i++) {
      const { data: log, error: logErr } = await adminClient
        .from('attendance_logs')
        .insert({
          student_id: testStudentId,
          class_id: testClassId,
          status: 'absent', // Deduct sessions
          logged_by: testTeacherId,
          log_date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        })
        .select()
        .single();

      expect(logErr).toBeNull();
      attendanceIds.push(log.id);

      // Verify sessions remaining decrements
      const { data: sub } = await adminClient
        .from('student_subscriptions')
        .select('sessions_remaining, status')
        .eq('id', testSubscriptionId)
        .single();

      expect(sub.sessions_remaining).toBe(8 - i);
      if (i === 8) {
        expect(sub.status).toBe('completed');
      } else {
        expect(sub.status).toBe('active');
      }
    }

    // Verify teacher payout has been automatically generated for this completed block
    const { data: payout, error: payoutErr } = await adminClient
      .from('teacher_payouts')
      .select('*')
      .eq('teacher_id', testTeacherId)
      .eq('class_id', testClassId)
      .eq('status', 'pending')
      .single();

    expect(payoutErr).toBeNull();
    expect(payout.amount).toBe(1500); // 1500 DA from class teacher_pay_per_student
  });

  test('3. Attendance delete (Undo) rolls back subscription and removes payout', async () => {
    // Find the last attendance log
    const { data: lastLog } = await adminClient
      .from('attendance_logs')
      .select('id')
      .eq('student_id', testStudentId)
      .eq('class_id', testClassId)
      .order('log_date', { ascending: false })
      .limit(1)
      .single();

    // Delete the 8th attendance log
    const { error: delErr } = await adminClient
      .from('attendance_logs')
      .delete()
      .eq('id', lastLog.id);

    expect(delErr).toBeNull();

    // Verify subscription status is rolled back to active with 1 session remaining
    const { data: sub } = await adminClient
      .from('student_subscriptions')
      .select('sessions_remaining, status')
      .eq('id', testSubscriptionId)
      .single();

    expect(sub.sessions_remaining).toBe(1);
    expect(sub.status).toBe('active');

    // Verify the generated teacher payout has been automatically deleted
    const { data: payouts } = await adminClient
      .from('teacher_payouts')
      .select('*')
      .eq('teacher_id', testTeacherId)
      .eq('class_id', testClassId);

    expect(payouts.length).toBe(0);
  });

  test('4. Security: RLS policies enforce role boundary constraints', async () => {
    // Attempt to select from payments using standard anonClient (unauthenticated or student role)
    const { data, error } = await anonClient
      .from('payments')
      .select('*');

    // Should return empty array or throw policy validation error
    if (error) {
      expect(error.message).toContain('policy');
    } else {
      expect(data.length).toBe(0);
    }
  });
});
