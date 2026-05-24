-- Enable replica identity FULL for complete payload updates
ALTER TABLE public.student_subscriptions REPLICA IDENTITY FULL;
ALTER TABLE public.attendance_logs REPLICA IDENTITY FULL;
ALTER TABLE public.teacher_payouts REPLICA IDENTITY FULL;

-- Recreate publication for Realtime
DROP PUBLICATION IF EXISTS supabase_realtime;
CREATE PUBLICATION supabase_realtime FOR TABLE 
  public.student_subscriptions, 
  public.attendance_logs, 
  public.teacher_payouts;
