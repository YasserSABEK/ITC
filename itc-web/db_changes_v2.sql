-- 1. Add JSONB schedules to `classes` table to support multiple sessions per week
ALTER TABLE public.classes
ADD COLUMN IF NOT EXISTS schedules jsonb DEFAULT '[]'::jsonb;

-- 2. Migrate existing schedule data into the JSONB array securely
UPDATE public.classes
SET schedules = jsonb_build_array(
    jsonb_build_object(
        'day_of_week', day_of_week,
        'start_time', start_time,
        'end_time', end_time
    )
)
WHERE day_of_week IS NOT NULL 
  AND (schedules IS NULL OR schedules = '[]'::jsonb);
