-- Lichee Full Neon Schema (Lakebase Postgres)
-- Compatible with Neon Auth (user_id TEXT) and local/default mode

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- LAYER 1: ROUTINES & PREFERENCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id TEXT PRIMARY KEY DEFAULT 'default',
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  stimulus_mode TEXT NOT NULL DEFAULT 'normal' CHECK (stimulus_mode IN ('normal', 'low_stimulus', 'quick_action')),
  protein_target_g NUMERIC(6, 1) NOT NULL DEFAULT 130.0,
  calories_target INTEGER NOT NULL DEFAULT 2200,
  hydration_target_ml INTEGER NOT NULL DEFAULT 3000,
  sleep_target_hours NUMERIC(4, 2) NOT NULL DEFAULT 7.5,
  required_attendance_pct NUMERIC(5, 2) NOT NULL DEFAULT 75.0,
  relief_checkin_delay_minutes INTEGER NOT NULL DEFAULT 60,
  morning_boot_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  evening_shutdown_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.routine_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  category TEXT NOT NULL CHECK (category IN ('task', 'gym', 'medication', 'meal', 'sleep', 'custom')),
  title TEXT NOT NULL,
  days_of_week INTEGER[] NOT NULL DEFAULT '{1,2,3,4,5}',
  start_time TIME,
  end_time TIME,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- LAYER 2: EVENTS & DOMAIN TABLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  event_type TEXT NOT NULL CHECK (
    event_type IN ('sleep', 'meal', 'hydration', 'medication', 'gym', 'task', 'migraine', 'ritual')
  ),
  title TEXT NOT NULL,
  subtitle TEXT,
  scheduled_at TIMESTAMPTZ,
  occurred_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'not_recorded' CHECK (status IN ('completed', 'delayed', 'skipped', 'not_recorded')),
  deviation_minutes INTEGER GENERATED ALWAYS AS (
    CASE
      WHEN scheduled_at IS NOT NULL AND occurred_at IS NOT NULL
      THEN ROUND(EXTRACT(EPOCH FROM (occurred_at - scheduled_at)) / 60.0)::INTEGER
      ELSE NULL
    END
  ) STORED,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'routine', 'quick_log', 'migraine_hitl')),
  reference_table TEXT,
  reference_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.migraine_episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  stage TEXT NOT NULL DEFAULT 'active' CHECK (stage IN ('warning', 'active', 'recovering', 'resolved')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  pain_intensity SMALLINT CHECK (pain_intensity BETWEEN 1 AND 10),
  pain_location TEXT,
  symptoms TEXT[] NOT NULL DEFAULT '{}',
  suspected_triggers TEXT[] NOT NULL DEFAULT '{}',
  hitl_reviewed BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  name TEXT NOT NULL,
  strength TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('preventative', 'rescue')),
  prescribed_schedule TEXT,
  schedule_start_date DATE,
  schedule_phases JSONB NOT NULL DEFAULT '[]'::jsonb,
  stock_remaining NUMERIC(6, 2) NOT NULL DEFAULT 0,
  refill_threshold INTEGER NOT NULL DEFAULT 5,
  relief_checkin_minutes INTEGER NOT NULL DEFAULT 60,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.medication_doses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  medication_id UUID NOT NULL REFERENCES public.medications(id) ON DELETE CASCADE,
  migraine_episode_id UUID REFERENCES public.migraine_episodes(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ,
  taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  side_effects TEXT,
  post_dose_relief SMALLINT CHECK (post_dose_relief BETWEEN 1 AND 10),
  relief_recorded_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.food_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT,
  name TEXT NOT NULL,
  serving_label TEXT NOT NULL DEFAULT '1 serving',
  calories INTEGER NOT NULL DEFAULT 0,
  protein_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  carbs_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  fats_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  is_preset BOOLEAN NOT NULL DEFAULT FALSE,
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.meal_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  meal_date DATE NOT NULL DEFAULT CURRENT_DATE,
  meal_slot TEXT NOT NULL CHECK (meal_slot IN ('breakfast', 'lunch', 'dinner', 'snacks')),
  planned_name TEXT,
  actual_name TEXT,
  food_item_id UUID REFERENCES public.food_items(id) ON DELETE SET NULL,
  servings NUMERIC(5, 2) NOT NULL DEFAULT 1.0,
  calories INTEGER NOT NULL DEFAULT 0,
  protein_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  carbs_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  fats_g NUMERIC(6, 1) NOT NULL DEFAULT 0,
  is_planned_only BOOLEAN NOT NULL DEFAULT FALSE,
  logged_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.hydration_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  amount_ml INTEGER NOT NULL CHECK (amount_ml > 0),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  split_name TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'not_recorded' CHECK (status IN ('completed', 'delayed', 'skipped', 'not_recorded')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  session_id UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  set_number INTEGER NOT NULL,
  reps INTEGER NOT NULL,
  weight_kg NUMERIC(6, 2) NOT NULL DEFAULT 0,
  rest_seconds INTEGER,
  is_pr BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  name TEXT NOT NULL,
  code TEXT,
  faculty TEXT,
  room TEXT,
  required_attendance_pct NUMERIC(5, 2) NOT NULL DEFAULT 75.0,
  total_classes INTEGER NOT NULL DEFAULT 0,
  attended_classes INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  workspace TEXT NOT NULL DEFAULT 'Personal' CHECK (
    workspace IN ('College', 'ThirdEye', 'Karmaveon Technologies', 'Personal', 'Other')
  ),
  title TEXT NOT NULL,
  description TEXT,
  kanban_status TEXT NOT NULL DEFAULT 'todo' CHECK (kanban_status IN ('todo', 'in_progress', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_at TIMESTAMPTZ,
  reminder_at TIMESTAMPTZ,
  subtasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  deferred_by_migraine BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- LAYER 3: OBSERVATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.daily_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  ritual_type TEXT NOT NULL CHECK (ritual_type IN ('morning_boot', 'evening_shutdown')),
  sleep_quality SMALLINT CHECK (sleep_quality BETWEEN 1 AND 5),
  sleep_duration_hours NUMERIC(4, 2),
  energy_level SMALLINT CHECK (energy_level BETWEEN 1 AND 5),
  stress_level SMALLINT CHECK (stress_level BETWEEN 1 AND 5),
  early_warning_signs TEXT[] NOT NULL DEFAULT '{}',
  workout_status TEXT,
  migraine_check TEXT,
  skipped BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, checkin_date, ritual_type)
);

CREATE TABLE IF NOT EXISTS public.episode_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  episode_id UUID NOT NULL REFERENCES public.migraine_episodes(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('warning', 'active', 'recovering', 'resolved')),
  pain_intensity SMALLINT CHECK (pain_intensity BETWEEN 1 AND 10),
  post_dose_relief SMALLINT CHECK (post_dose_relief BETWEEN 1 AND 10),
  notes TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.body_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL DEFAULT 'default',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  weight_kg NUMERIC(5, 2),
  body_fat_pct NUMERIC(4, 1),
  waist_cm NUMERIC(5, 1),
  notes TEXT
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_neon_timeline_user_sched ON public.timeline_events(user_id, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_neon_migraine_user_start ON public.migraine_episodes(user_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_neon_meal_user_date ON public.meal_logs(user_id, meal_date DESC);
CREATE INDEX IF NOT EXISTS idx_neon_tasks_user_due ON public.tasks(user_id, due_at);

-- ============================================================================
-- SEED INDIAN FOOD PRESETS (IDEMPOTENT)
-- ============================================================================
INSERT INTO public.food_items (user_id, name, serving_label, calories, protein_g, carbs_g, fats_g, is_preset)
SELECT NULL, v.name, v.serving_label, v.calories, v.protein_g, v.carbs_g, v.fats_g, TRUE
FROM (
  VALUES
    ('Paneer (100g)', '100g', 265, 18.3, 1.2, 20.8),
    ('Boiled Eggs (2 whole)', '2 eggs', 155, 13.0, 1.1, 10.6),
    ('Toor / Moong Dal (1 katori)', '150g cooked', 165, 9.0, 26.0, 2.5),
    ('Chicken Breast (150g cooked)', '150g', 248, 46.5, 0.0, 5.4),
    ('Whole Wheat Roti (1 pc)', '1 roti (35g)', 105, 3.2, 21.0, 0.8),
    ('Steamed Rice (1 katori)', '150g cooked', 195, 4.0, 42.0, 0.5),
    ('Toned Milk (250ml)', '1 glass', 150, 7.8, 12.0, 7.5),
    ('Whey Protein (1 scoop)', '30g scoop', 120, 24.0, 3.0, 1.5)
) AS v(name, serving_label, calories, protein_g, carbs_g, fats_g)
WHERE NOT EXISTS (
  SELECT 1 FROM public.food_items f WHERE f.name = v.name AND f.is_preset = TRUE
);
