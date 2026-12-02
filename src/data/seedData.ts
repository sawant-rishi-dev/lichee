import type {
  DailyCheckin,
  FoodItem,
  LicheeTask,
  MealLog,
  Medication,
  MedicationDose,
  MigraineEpisode,
  Subject,
  TimelineEvent,
  UserPreferences,
  WorkoutSession,
} from '@/types/lichee';

const todayDate = () => new Date().toISOString().slice(0, 10);
const atTodayTime = (hh: number, mm: number) => {
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  stimulus_mode: 'normal',
  protein_target_g: 130,
  calories_target: 2200,
  hydration_target_ml: 3000,
  sleep_target_hours: 7.5,
  required_attendance_pct: 75,
  relief_checkin_delay_minutes: 60,
  morning_boot_enabled: true,
  evening_shutdown_enabled: true,
};

export const INDIAN_FOOD_PRESETS: FoodItem[] = [
  { id: 'food-paneer', name: 'Paneer (100g)', serving_label: '100g', calories: 265, protein_g: 18.3, carbs_g: 1.2, fats_g: 20.8, is_preset: true, is_favorite: true },
  { id: 'food-eggs', name: 'Boiled Eggs (2 whole)', serving_label: '2 eggs', calories: 155, protein_g: 13.0, carbs_g: 1.1, fats_g: 10.6, is_preset: true, is_favorite: true },
  { id: 'food-dal', name: 'Toor / Moong Dal (1 katori)', serving_label: '150g cooked', calories: 165, protein_g: 9.0, carbs_g: 26.0, fats_g: 2.5, is_preset: true, is_favorite: false },
  { id: 'food-chicken', name: 'Chicken Breast (150g cooked)', serving_label: '150g', calories: 248, protein_g: 46.5, carbs_g: 0.0, fats_g: 5.4, is_preset: true, is_favorite: true },
  { id: 'food-roti', name: 'Whole Wheat Roti (1 pc)', serving_label: '1 roti (35g)', calories: 105, protein_g: 3.2, carbs_g: 21.0, fats_g: 0.8, is_preset: true, is_favorite: false },
  { id: 'food-rice', name: 'Steamed Rice (1 katori)', serving_label: '150g cooked', calories: 195, protein_g: 4.0, carbs_g: 42.0, fats_g: 0.5, is_preset: true, is_favorite: false },
  { id: 'food-milk', name: 'Toned Milk (250ml)', serving_label: '1 glass', calories: 150, protein_g: 7.8, carbs_g: 12.0, fats_g: 7.5, is_preset: true, is_favorite: false },
  { id: 'food-whey', name: 'Whey Protein (1 scoop)', serving_label: '30g scoop', calories: 120, protein_g: 24.0, carbs_g: 3.0, fats_g: 1.5, is_preset: true, is_favorite: true },
];

export const INITIAL_MEDICATIONS: Medication[] = [
  {
    id: 'med-propranolol',
    name: 'Propranolol LA',
    strength: '40 mg',
    category: 'preventative',
    prescribed_schedule: 'Daily · 08:30 AM',
    stock_remaining: 18,
    refill_threshold: 5,
    relief_checkin_minutes: 60,
    is_active: true,
  },
  {
    id: 'med-magnesium',
    name: 'Magnesium Glycinate',
    strength: '400 mg',
    category: 'preventative',
    prescribed_schedule: 'Nightly · 10:00 PM',
    stock_remaining: 4,
    refill_threshold: 5,
    relief_checkin_minutes: 60,
    is_active: true,
  },
  {
    id: 'med-sumatriptan',
    name: 'Sumatriptan',
    strength: '50 mg',
    category: 'rescue',
    prescribed_schedule: 'As needed at onset',
    stock_remaining: 6,
    refill_threshold: 2,
    relief_checkin_minutes: 60,
    is_active: true,
  },
  {
    id: 'med-naproxen',
    name: 'Naproxen Sodium',
    strength: '500 mg',
    category: 'rescue',
    prescribed_schedule: 'As needed (rescue)',
    stock_remaining: 8,
    refill_threshold: 3,
    relief_checkin_minutes: 45,
    is_active: true,
  },
];

export const INITIAL_DOSES: MedicationDose[] = [
  {
    id: 'dose-1',
    medication_id: 'med-propranolol',
    medication_name: 'Propranolol LA 40 mg',
    category: 'preventative',
    scheduled_at: atTodayTime(8, 30),
    taken_at: atTodayTime(8, 42),
  },
];

export const INITIAL_SUBJECTS: Subject[] = [
  {
    id: 'sub-ml',
    name: 'Machine Learning',
    code: 'CS-401',
    faculty: 'Dr. Nair',
    room: 'LH-204',
    required_attendance_pct: 75,
    total_classes: 32,
    attended_classes: 27,
    next_slot: 'Today · 11:00 AM',
  },
  {
    id: 'sub-dbms',
    name: 'Distributed Systems',
    code: 'CS-403',
    faculty: 'Prof. Kulkarni',
    room: 'LH-108',
    required_attendance_pct: 75,
    total_classes: 28,
    attended_classes: 22,
    next_slot: 'Today · 02:00 PM',
  },
  {
    id: 'sub-hci',
    name: 'Human-Computer Interaction',
    code: 'CS-412',
    faculty: 'Dr. Sharma',
    room: 'Lab-3',
    required_attendance_pct: 75,
    total_classes: 20,
    attended_classes: 14,
    next_slot: 'Tomorrow · 09:30 AM',
  },
];

export const INITIAL_TASKS: LicheeTask[] = [
  {
    id: 'task-1',
    workspace: 'College',
    title: 'Submit Distributed Systems Raft Lab Report',
    kanban_status: 'in_progress',
    priority: 'high',
    due_at: atTodayTime(23, 59),
    subtasks: [
      { id: 'st-1', title: 'Run leader election trace', done: true },
      { id: 'st-2', title: 'Export latency plots', done: false },
    ],
  },
  {
    id: 'task-2',
    workspace: 'ThirdEye',
    title: 'Review inference latency benchmarks',
    kanban_status: 'todo',
    priority: 'medium',
    due_at: new Date(Date.now() + 86400 * 1000).toISOString(),
    subtasks: [],
  },
  {
    id: 'task-3',
    workspace: 'Karmaveon Technologies',
    title: 'Prepare sprint architecture notes',
    kanban_status: 'todo',
    priority: 'medium',
    due_at: new Date(Date.now() + 2 * 86400 * 1000).toISOString(),
    subtasks: [],
  },
  {
    id: 'task-4',
    workspace: 'Personal',
    title: 'Refill Magnesium Glycinate prescription',
    kanban_status: 'todo',
    priority: 'low',
    due_at: new Date(Date.now() + 86400 * 1000).toISOString(),
    subtasks: [],
  },
];

export const INITIAL_MEALS = (): MealLog[] => [
  {
    id: 'meal-1',
    meal_date: todayDate(),
    meal_slot: 'breakfast',
    planned_name: 'Boiled Eggs + Toned Milk',
    actual_name: 'Boiled Eggs (2 whole) + Toned Milk (250ml)',
    servings: 1,
    calories: 305,
    protein_g: 20.8,
    carbs_g: 13.1,
    fats_g: 18.1,
    is_planned_only: false,
    logged_at: atTodayTime(8, 15),
  },
  {
    id: 'meal-2',
    meal_date: todayDate(),
    meal_slot: 'lunch',
    planned_name: 'Paneer (100g) + 2 Roti + Dal',
    actual_name: 'Paneer (100g) + 2 Whole Wheat Roti + Dal',
    servings: 1,
    calories: 640,
    protein_g: 33.7,
    carbs_g: 69.2,
    fats_g: 24.9,
    is_planned_only: false,
    logged_at: atTodayTime(13, 10),
  },
  {
    id: 'meal-3',
    meal_date: todayDate(),
    meal_slot: 'dinner',
    planned_name: 'Chicken Breast (150g) + Rice',
    is_planned_only: true,
    servings: 1,
    calories: 443,
    protein_g: 50.5,
    carbs_g: 42.0,
    fats_g: 5.9,
  },
];

export const INITIAL_TIMELINE = (): TimelineEvent[] => [
  {
    id: 'ev-sleep',
    event_type: 'sleep',
    title: 'Sleep Check-In',
    subtitle: '7h 20m · Quality 4/5',
    scheduled_at: atTodayTime(7, 30),
    occurred_at: atTodayTime(7, 35),
    status: 'completed',
    deviation_minutes: 5,
    source: 'routine',
  },
  {
    id: 'ev-med-am',
    event_type: 'medication',
    title: 'Propranolol LA 40 mg',
    subtitle: 'Preventative · Morning window',
    scheduled_at: atTodayTime(8, 30),
    occurred_at: atTodayTime(8, 42),
    status: 'completed',
    deviation_minutes: 12,
    source: 'routine',
  },
  {
    id: 'ev-bfast',
    event_type: 'meal',
    title: 'Breakfast · Eggs & Toned Milk',
    subtitle: '20.8g protein · 305 kcal',
    scheduled_at: atTodayTime(8, 15),
    occurred_at: atTodayTime(8, 15),
    status: 'completed',
    deviation_minutes: 0,
    source: 'manual',
  },
  {
    id: 'ev-task-1',
    event_type: 'task',
    title: 'Run leader election trace',
    subtitle: 'College · Distributed Systems Raft Lab',
    scheduled_at: atTodayTime(11, 0),
    occurred_at: atTodayTime(11, 0),
    status: 'completed',
    deviation_minutes: 0,
    source: 'routine',
    reference_id: 'task-1',
  },
  {
    id: 'ev-lunch',
    event_type: 'meal',
    title: 'Lunch · Paneer, Roti & Dal',
    subtitle: '33.7g protein · 640 kcal',
    scheduled_at: atTodayTime(13, 0),
    occurred_at: atTodayTime(13, 10),
    status: 'completed',
    deviation_minutes: 10,
    source: 'manual',
  },
  {
    id: 'ev-task-2',
    event_type: 'task',
    title: 'Review inference latency benchmarks',
    subtitle: 'ThirdEye · Priority medium',
    scheduled_at: atTodayTime(14, 0),
    status: 'not_recorded',
    source: 'routine',
    reference_id: 'task-2',
  },
  {
    id: 'ev-gym',
    event_type: 'gym',
    title: 'Push Day (Chest, Shoulders, Triceps)',
    subtitle: 'Planned 45–60 min session',
    scheduled_at: atTodayTime(18, 0),
    status: 'not_recorded',
    source: 'routine',
  },
  {
    id: 'ev-med-pm',
    event_type: 'medication',
    title: 'Magnesium Glycinate 400 mg',
    subtitle: 'Preventative · Night window',
    scheduled_at: atTodayTime(22, 0),
    status: 'not_recorded',
    source: 'routine',
  },
];

export const INITIAL_MIGRAINES: MigraineEpisode[] = [
  {
    id: 'mig-past-1',
    stage: 'resolved',
    started_at: new Date(Date.now() - 4 * 86400 * 1000).toISOString(),
    resolved_at: new Date(Date.now() - 4 * 86400 * 1000 + 4.5 * 3600 * 1000).toISOString(),
    pain_intensity: 6,
    pain_location: 'Left temple',
    symptoms: ['Light sensitivity', 'Mild nausea'],
    suspected_triggers: ['Late lunch', 'Low hydration'],
    hitl_reviewed: true,
    notes: 'Resolved after Sumatriptan 50mg and dark room rest.',
  },
];

export const INITIAL_WORKOUT: WorkoutSession = {
  id: 'wo-today',
  split_name: 'Push Day',
  scheduled_at: atTodayTime(18, 0),
  status: 'not_recorded',
  exercises: [
    {
      id: 'ex-1',
      name: 'Incline Dumbbell Press',
      sets: [
        { set_number: 1, reps: 10, weight_kg: 22.5 },
        { set_number: 2, reps: 9, weight_kg: 22.5 },
      ],
    },
    {
      id: 'ex-2',
      name: 'Overhead Barbell Press',
      sets: [
        { set_number: 1, reps: 8, weight_kg: 40 },
      ],
    },
  ],
};

export const INITIAL_CHECKINS: DailyCheckin[] = [];
