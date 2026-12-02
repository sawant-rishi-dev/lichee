export type ThemeMode = 'dark' | 'light';
export type StimulusMode = 'normal' | 'low_stimulus' | 'quick_action';

export type EventStatus = 'completed' | 'delayed' | 'skipped' | 'not_recorded';

export type TimelineEventType =
  | 'sleep'
  | 'meal'
  | 'hydration'
  | 'medication'
  | 'gym'
  | 'task'
  | 'migraine'
  | 'ritual';

export type MigraineStage = 'warning' | 'active' | 'recovering' | 'resolved';

export type MedicationCategory = 'preventative' | 'rescue';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type WorkspaceName =
  | 'College'
  | 'ThirdEye'
  | 'Karmaveon Technologies'
  | 'Personal'
  | 'Other';

export type KanbanStatus = 'todo' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface UserPreferences {
  theme: ThemeMode;
  stimulus_mode: StimulusMode;
  protein_target_g: number;
  calories_target: number;
  hydration_target_ml: number;
  sleep_target_hours: number;
  required_attendance_pct: number;
  relief_checkin_delay_minutes: number;
  morning_boot_enabled: boolean;
  evening_shutdown_enabled: boolean;
}

export interface TimelineEvent {
  id: string;
  event_type: TimelineEventType;
  title: string;
  subtitle?: string;
  scheduled_at?: string;
  occurred_at?: string;
  status: EventStatus;
  deviation_minutes?: number | null;
  source: 'manual' | 'routine' | 'quick_log' | 'migraine_hitl';
  reference_id?: string;
  metadata?: Record<string, unknown>;
}

export interface MigraineEpisode {
  id: string;
  stage: MigraineStage;
  started_at: string;
  resolved_at?: string | null;
  pain_intensity?: number | null;
  pain_location?: string;
  symptoms: string[];
  suspected_triggers: string[];
  hitl_reviewed: boolean;
  notes?: string;
}

export type MedicationFrequency = 'daily' | 'alternate_days' | 'every_n_days' | 'as_needed';

export interface MedicationSchedulePhase {
  id: string;
  dose_amount: number;
  frequency: MedicationFrequency;
  interval_days?: number;
  duration_days?: number | null;
  time_of_day?: string;
}

export interface Medication {
  id: string;
  name: string;
  strength: string;
  category: MedicationCategory;
  prescribed_schedule?: string;
  stock_remaining: number;
  refill_threshold: number;
  relief_checkin_minutes: number;
  is_active: boolean;
  schedule_start_date?: string;
  schedule_phases?: MedicationSchedulePhase[];
}

export interface MedicationDose {
  id: string;
  medication_id: string;
  medication_name: string;
  category: MedicationCategory;
  migraine_episode_id?: string | null;
  scheduled_at?: string;
  taken_at: string;
  side_effects?: string;
  post_dose_relief?: number | null;
  relief_recorded_at?: string | null;
}

export interface FoodItem {
  id: string;
  name: string;
  serving_label: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  is_preset: boolean;
  is_favorite: boolean;
}

export interface MealLog {
  id: string;
  meal_date: string;
  meal_slot: MealSlot;
  planned_name?: string;
  actual_name?: string;
  servings: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  is_planned_only: boolean;
  logged_at?: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  faculty: string;
  room: string;
  required_attendance_pct: number;
  total_classes: number;
  attended_classes: number;
  next_slot?: string;
}

export interface LicheeTask {
  id: string;
  workspace: WorkspaceName;
  title: string;
  description?: string;
  kanban_status: KanbanStatus;
  priority: TaskPriority;
  due_at?: string;
  reminder_at?: string;
  subtasks: { id: string; title: string; done: boolean }[];
  deferred_by_migraine?: boolean;
}

export interface DailyCheckin {
  id: string;
  checkin_date: string;
  ritual_type: 'morning_boot' | 'evening_shutdown';
  sleep_quality?: number;
  sleep_duration_hours?: number;
  energy_level?: number;
  stress_level?: number;
  early_warning_signs: string[];
  workout_status?: string;
  migraine_check?: string;
  skipped: boolean;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  split_name: string;
  scheduled_at?: string;
  started_at?: string;
  ended_at?: string;
  status: EventStatus;
  exercises: {
    id: string;
    name: string;
    sets: { set_number: number; reps: number; weight_kg: number; is_pr?: boolean }[];
  }[];
}

export type MoneyTransactionKind = 'earn' | 'spend' | 'debt_add' | 'debt_clear';

export interface MoneyTransaction {
  id: string;
  kind: MoneyTransactionKind;
  amount: number;
  note?: string;
  created_at: string;
}

export interface LicheeNote {
  id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}
