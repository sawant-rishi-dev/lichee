-- Lichee: Three-Layer Event-Driven Personal Health & Lifestyle Schema
-- Layer 1: Routines (Baselines)
-- Layer 2: Events (Timestamped Reality)
-- Layer 3: Observations (Subjective States)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- LAYER 1: ROUTINES (BASELINES)
-- ============================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'Friend',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.routine_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('task', 'gym', 'medication', 'meal', 'sleep', 'custom')),
  title TEXT NOT NULL,
  days_of_week INTEGER[] NOT NULL DEFAULT '{1,2,3,4,5}', -- 0=Sun .. 6=Sat
  start_time TIME,
  end_time TIME,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- LAYER 2: EVENTS (TIMESTAMPED REALITY) & DOMAIN TABLES
-- ============================================================================
CREATE TABLE public.timeline_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('sleep', 'meal', 'hydration', 'medication', 'gym', 'task', 'migraine', 'ritual')
  ),
  title TEXT NOT NULL,
  subtitle TEXT,
  scheduled_at TIMESTAMPTZ,
  occurred_at TIMESTAMPTZ,
  -- Anti-micromanagement: missing logs default to 'not_recorded', never auto-'skipped'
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

CREATE TABLE public.migraine_episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.medications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.medication_doses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.food_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL allowed for global Indian presets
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

CREATE TABLE public.meal_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.hydration_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_ml INTEGER NOT NULL CHECK (amount_ml > 0),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.workout_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  split_name TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'not_recorded' CHECK (status IN ('completed', 'delayed', 'skipped', 'not_recorded')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.workout_sets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  set_number INTEGER NOT NULL,
  reps INTEGER NOT NULL,
  weight_kg NUMERIC(6, 2) NOT NULL DEFAULT 0,
  rest_seconds INTEGER,
  is_pr BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace TEXT NOT NULL DEFAULT 'Personal' CHECK (
    workspace IN ('College', 'ThirdEye', 'Karmaveon Technologies', 'Personal', 'Other')
  ),
  title TEXT NOT NULL,
  description TEXT,
  kanban_status TEXT NOT NULL DEFAULT 'todo' CHECK (kanban_status IN ('todo', 'in_progress', 'completed')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  due_at TIMESTAMPTZ,
  subtasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  deferred_by_migraine BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- LAYER 3: OBSERVATIONS (SUBJECTIVE STATES)
-- ============================================================================
CREATE TABLE public.daily_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE TABLE public.episode_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  episode_id UUID NOT NULL REFERENCES public.migraine_episodes(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('warning', 'active', 'recovering', 'resolved')),
  pain_intensity SMALLINT CHECK (pain_intensity BETWEEN 1 AND 10),
  post_dose_relief SMALLINT CHECK (post_dose_relief BETWEEN 1 AND 10),
  notes TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.body_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  weight_kg NUMERIC(5, 2),
  body_fat_pct NUMERIC(4, 1),
  waist_cm NUMERIC(5, 1),
  notes TEXT
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX idx_timeline_events_user_sched ON public.timeline_events(user_id, scheduled_at DESC);
CREATE INDEX idx_timeline_events_user_occ ON public.timeline_events(user_id, occurred_at DESC);
CREATE INDEX idx_migraine_episodes_user_start ON public.migraine_episodes(user_id, started_at DESC);
CREATE INDEX idx_medication_doses_user_taken ON public.medication_doses(user_id, taken_at DESC);
CREATE INDEX idx_meal_logs_user_date ON public.meal_logs(user_id, meal_date DESC);
CREATE INDEX idx_hydration_logs_user_logged ON public.hydration_logs(user_id, logged_at DESC);
CREATE INDEX idx_tasks_user_due ON public.tasks(user_id, due_at);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_user_preferences_updated BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_routine_templates_updated BEFORE UPDATE ON public.routine_templates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_timeline_events_updated BEFORE UPDATE ON public.timeline_events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_migraine_episodes_updated BEFORE UPDATE ON public.migraine_episodes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_medications_updated BEFORE UPDATE ON public.medications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_meal_logs_updated BEFORE UPDATE ON public.meal_logs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_workout_sessions_updated BEFORE UPDATE ON public.workout_sessions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_subjects_updated BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_tasks_updated BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- AUTO-PROVISION PROFILE & PREFERENCES ON AUTH SIGNUP
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', 'Friend'));

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) ON EVERY USER TABLE
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timeline_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.migraine_episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medication_doses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hydration_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episode_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_metrics ENABLE ROW LEVEL SECURITY;

-- Profiles (keyed by id)
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- User-owned tables helper macro via explicit policies
CREATE POLICY "user_preferences_own" ON public.user_preferences FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "routine_templates_own" ON public.routine_templates FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "timeline_events_own" ON public.timeline_events FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "migraine_episodes_own" ON public.migraine_episodes FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "medications_own" ON public.medications FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "medication_doses_own" ON public.medication_doses FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "meal_logs_own" ON public.meal_logs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "hydration_logs_own" ON public.hydration_logs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "workout_sessions_own" ON public.workout_sessions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "workout_sets_own" ON public.workout_sets FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "subjects_own" ON public.subjects FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tasks_own" ON public.tasks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "daily_checkins_own" ON public.daily_checkins FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "episode_checkins_own" ON public.episode_checkins FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "body_metrics_own" ON public.body_metrics FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Food items: read global presets (user_id IS NULL AND is_preset) OR own items; write only own items
CREATE POLICY "food_items_select" ON public.food_items FOR SELECT USING (
  (user_id IS NULL AND is_preset = TRUE) OR auth.uid() = user_id
);
CREATE POLICY "food_items_insert" ON public.food_items FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "food_items_update" ON public.food_items FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "food_items_delete" ON public.food_items FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- SEED INDIAN FOOD PRESETS
-- ============================================================================
INSERT INTO public.food_items (user_id, name, serving_label, calories, protein_g, carbs_g, fats_g, is_preset) VALUES
  (NULL, 'Paneer (100g)', '100g', 265, 18.3, 1.2, 20.8, TRUE),
  (NULL, 'Boiled Eggs (2 whole)', '2 eggs', 155, 13.0, 1.1, 10.6, TRUE),
  (NULL, 'Toor / Moong Dal (1 katori)', '150g cooked', 165, 9.0, 26.0, 2.5, TRUE),
  (NULL, 'Chicken Breast (150g cooked)', '150g', 248, 46.5, 0.0, 5.4, TRUE),
  (NULL, 'Whole Wheat Roti (1 pc)', '1 roti (35g)', 105, 3.2, 21.0, 0.8, TRUE),
  (NULL, 'Steamed Rice (1 katori)', '150g cooked', 195, 4.0, 42.0, 0.5, TRUE),
  (NULL, 'Toned Milk (250ml)', '1 glass', 150, 7.8, 12.0, 7.5, TRUE),
  (NULL, 'Whey Protein (1 scoop)', '30g scoop', 120, 24.0, 3.0, 1.5, TRUE);
