import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { apiUrl } from '@/lib/api';
import type {
  DailyCheckin,
  EventStatus,
  FoodItem,
  LicheeNote,
  LicheeTask,
  MealLog,
  MealSlot,
  Medication,
  MedicationDose,
  MigraineEpisode,
  MigraineStage,
  MoneyTransaction,
  Subject,
  TaskPriority,
  TimelineEvent,
  TimelineEventType,
  UserPreferences,
  WorkoutSession,
} from '@/types/lichee';
import {
  DEFAULT_PREFERENCES,
  INDIAN_FOOD_PRESETS,
  INITIAL_CHECKINS,
  INITIAL_DOSES,
  INITIAL_MEALS,
  INITIAL_MEDICATIONS,
  INITIAL_MIGRAINES,
  INITIAL_SUBJECTS,
  INITIAL_TASKS,
  INITIAL_TIMELINE,
  INITIAL_WORKOUT,
} from '@/data/seedData';
import { useThemeStimulus } from '@/context/ThemeStimulusContext';

interface LicheeState {
  preferences: UserPreferences;
  timeline: TimelineEvent[];
  migraines: MigraineEpisode[];
  medications: Medication[];
  doses: MedicationDose[];
  foods: FoodItem[];
  meals: MealLog[];
  hydrationMl: number;
  subjects: Subject[];
  tasks: LicheeTask[];
  checkins: DailyCheckin[];
  workout: WorkoutSession;
  haveBalance: number;
  debtBalance: number;
  moneyTransactions: MoneyTransaction[];
  notes: LicheeNote[];
}

export type SyncStatus = 'synced' | 'syncing' | 'local';

interface LicheeDataContextValue extends LicheeState {
  activeMigraine: MigraineEpisode | undefined;
  syncStatus: SyncStatus;
  logWater: (amountMl: number) => void;
  startMigraine: (initialStage?: MigraineStage) => MigraineEpisode;
  updateMigraine: (id: string, patch: Partial<MigraineEpisode>) => void;
  advanceMigraineStage: (id: string, nextStage: MigraineStage) => void;
  applyMigraineHitlAdjustments: (
    episodeId: string,
    options: { shiftGym: boolean; deferTasks: boolean; enableLowStimulus: boolean },
  ) => void;
  logMedicationDose: (medicationId: string, episodeId?: string) => void;
  addMedication: (med: Omit<Medication, 'id'>) => void;
  updateMedication: (id: string, patch: Partial<Medication>) => void;
  recordDoseRelief: (doseId: string, relief: number) => void;
  logMeal: (params: {
    slot: MealSlot;
    food: FoodItem;
    servings: number;
  }) => void;
  updateTimelineStatus: (eventId: string, status: EventStatus) => void;
  scheduleEvent: (params: {
    title: string;
    subtitle?: string;
    event_type: TimelineEventType;
    scheduled_at: string;
  }) => void;
  submitRitual: (checkin: Omit<DailyCheckin, 'id' | 'checkin_date'>) => void;
  toggleTaskStatus: (taskId: string) => void;
  completeTask: (taskId: string) => void;
  setTaskPriority: (taskId: string, priority: TaskPriority) => void;
  setTaskReminder: (taskId: string, reminderAt?: string) => void;
  updateTask: (taskId: string, patch: Partial<LicheeTask>) => void;
  addTask: (task: Omit<LicheeTask, 'id'>) => void;
  addNote: (title: string, content: string) => void;
  updateNote: (id: string, patch: Partial<LicheeNote>) => void;
  deleteNote: (id: string) => void;
  addWorkoutSet: (exerciseId: string, reps: number, weight_kg: number) => void;
  completeWorkout: () => void;
  addHaveMoney: (amount: number, note?: string) => void;
  spendMoney: (amount: number, note?: string, fromHave?: boolean) => void;
  addDebt: (amount: number, note?: string) => void;
  clearDebtWithHave: (amount: number, note?: string) => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'lichee:state:v1';

const createInitialState = (): LicheeState => ({
  preferences: DEFAULT_PREFERENCES,
  timeline: INITIAL_TIMELINE(),
  migraines: INITIAL_MIGRAINES,
  medications: INITIAL_MEDICATIONS,
  doses: INITIAL_DOSES,
  foods: INDIAN_FOOD_PRESETS,
  meals: INITIAL_MEALS(),
  hydrationMl: 1500,
  subjects: INITIAL_SUBJECTS,
  tasks: INITIAL_TASKS,
  checkins: INITIAL_CHECKINS,
  workout: INITIAL_WORKOUT,
  haveBalance: 500,
  debtBalance: 300,
  moneyTransactions: [
    {
      id: 'mtx-init-1',
      kind: 'earn',
      amount: 500,
      note: 'Starting Have balance',
      created_at: new Date(Date.now() - 86400 * 1000).toISOString(),
    },
    {
      id: 'mtx-init-2',
      kind: 'debt_add',
      amount: 300,
      note: 'Starting Debt',
      created_at: new Date(Date.now() - 86400 * 1000).toISOString(),
    },
  ],
  notes: [],
});

const LicheeDataContext = createContext<LicheeDataContextValue | undefined>(undefined);

export function LicheeDataProvider({ children }: { children: React.ReactNode }) {
  const { setStimulusMode } = useThemeStimulus();

  const [state, setState] = useState<LicheeState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...createInitialState(), ...(JSON.parse(raw) as Partial<LicheeState>) };
      }
    } catch {
      // Fallback to seed state
    }
    return createInitialState();
  });

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const hydratedFromRemoteRef = useRef(false);
  const skipNextRemotePushRef = useRef(false);

  // Initial pull from Neon Postgres (/api/state)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setSyncStatus('syncing');
        const res = await fetch(apiUrl('/api/state'));
        if (!res.ok) throw new Error('Sync unavailable');
        const data = (await res.json()) as {
          exists: boolean;
          state: Partial<LicheeState> | null;
        };
        if (cancelled) return;
        hydratedFromRemoteRef.current = true;
        if (data.exists && data.state) {
          skipNextRemotePushRef.current = true;
          setState({ ...createInitialState(), ...data.state });
        } else {
          // Seed Neon on first connection
          await fetch(apiUrl('/api/state'), {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state }),
          });
        }
        if (!cancelled) setSyncStatus('synced');
      } catch {
        if (!cancelled) setSyncStatus('local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist to localStorage immediately + debounce push to Neon Postgres
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }

    if (!hydratedFromRemoteRef.current) return;
    if (skipNextRemotePushRef.current) {
      skipNextRemotePushRef.current = false;
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        setSyncStatus('syncing');
        const res = await fetch(apiUrl('/api/state'), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state }),
        });
        setSyncStatus(res.ok ? 'synced' : 'local');
      } catch {
        setSyncStatus('local');
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [state]);

  const activeMigraine = state.migraines.find((m) => m.stage !== 'resolved');

  const logWater = (amountMl: number) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      hydrationMl: prev.hydrationMl + amountMl,
      timeline: [
        ...prev.timeline,
        {
          id: `ev-water-${Date.now()}`,
          event_type: 'hydration',
          title: `Water +${amountMl} ml`,
          subtitle: `Daily total: ${prev.hydrationMl + amountMl} ml`,
          occurred_at: now,
          status: 'completed',
          source: 'quick_log',
        },
      ],
    }));
  };

  const startMigraine = (initialStage: MigraineStage = 'active'): MigraineEpisode => {
    const now = new Date().toISOString();
    const episode: MigraineEpisode = {
      id: `mig-${Date.now()}`,
      stage: initialStage,
      started_at: now,
      symptoms: [],
      suspected_triggers: [],
      hitl_reviewed: false,
    };

    setState((prev) => ({
      ...prev,
      migraines: [episode, ...prev.migraines],
      timeline: [
        ...prev.timeline,
        {
          id: `ev-mig-${Date.now()}`,
          event_type: 'migraine',
          title: initialStage === 'warning' ? 'Migraine Warning (Prodrome)' : 'Migraine Attack Started',
          subtitle: 'Tap to add intensity, symptoms, or review schedule',
          occurred_at: now,
          status: 'completed',
          source: 'quick_log',
          reference_id: episode.id,
        },
      ],
    }));

    return episode;
  };

  const updateMigraine = (id: string, patch: Partial<MigraineEpisode>) => {
    setState((prev) => ({
      ...prev,
      migraines: prev.migraines.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const advanceMigraineStage = (id: string, nextStage: MigraineStage) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      migraines: prev.migraines.map((m) =>
        m.id === id
          ? {
              ...m,
              stage: nextStage,
              resolved_at: nextStage === 'resolved' ? now : m.resolved_at,
            }
          : m,
      ),
    }));
  };

  const applyMigraineHitlAdjustments = (
    episodeId: string,
    options: { shiftGym: boolean; deferTasks: boolean; enableLowStimulus: boolean },
  ) => {
    setState((prev) => ({
      ...prev,
      migraines: prev.migraines.map((m) =>
        m.id === episodeId ? { ...m, hitl_reviewed: true } : m,
      ),
      timeline: prev.timeline.map((ev) => {
        if (options.shiftGym && ev.event_type === 'gym' && ev.status === 'not_recorded') {
          return {
            ...ev,
            status: 'delayed',
            subtitle: 'Shifted to tomorrow (approved during Migraine Mode)',
            source: 'migraine_hitl',
          };
        }
        return ev;
      }),
      tasks: prev.tasks.map((t) =>
        options.deferTasks && t.kanban_status !== 'completed' && t.priority !== 'urgent'
          ? { ...t, deferred_by_migraine: true }
          : t,
      ),
    }));

    if (options.enableLowStimulus) {
      setStimulusMode('low_stimulus');
    }
  };

  const logMedicationDose = (medicationId: string, episodeId?: string) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const med = prev.medications.find((m) => m.id === medicationId);
      if (!med) return prev;

      const dose: MedicationDose = {
        id: `dose-${Date.now()}`,
        medication_id: med.id,
        medication_name: `${med.name} ${med.strength}`,
        category: med.category,
        migraine_episode_id: episodeId ?? null,
        taken_at: now,
      };

      // Update any matching not_recorded timeline event or append new one
      const hasPending = prev.timeline.some(
        (ev) =>
          ev.event_type === 'medication' &&
          ev.title.toLowerCase().includes(med.name.toLowerCase()) &&
          ev.status === 'not_recorded',
      );

      const updatedTimeline = hasPending
        ? prev.timeline.map((ev) =>
            ev.event_type === 'medication' &&
            ev.title.toLowerCase().includes(med.name.toLowerCase()) &&
            ev.status === 'not_recorded'
              ? { ...ev, status: 'completed' as EventStatus, occurred_at: now }
              : ev,
          )
        : [
            ...prev.timeline,
            {
              id: `ev-dose-${Date.now()}`,
              event_type: 'medication' as const,
              title: `${med.name} ${med.strength}`,
              subtitle: med.category === 'rescue' ? 'Rescue dose logged' : 'Preventative dose logged',
              occurred_at: now,
              status: 'completed' as EventStatus,
              source: 'quick_log' as const,
            },
          ];

      const activePhase = med.schedule_phases?.[0];
      const decrementBy = activePhase ? activePhase.dose_amount : 1;

      return {
        ...prev,
        medications: prev.medications.map((m) =>
          m.id === med.id
            ? { ...m, stock_remaining: Math.max(0, Math.round((m.stock_remaining - decrementBy) * 100) / 100) }
            : m,
        ),
        doses: [dose, ...prev.doses],
        timeline: updatedTimeline,
      };
    });
  };

  const addMedication = (med: Omit<Medication, 'id'>) => {
    setState((prev) => ({
      ...prev,
      medications: [...prev.medications, { ...med, id: `med-${Date.now()}` }],
    }));
  };

  const updateMedication = (id: string, patch: Partial<Medication>) => {
    setState((prev) => ({
      ...prev,
      medications: prev.medications.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const recordDoseRelief = (doseId: string, relief: number) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      doses: prev.doses.map((d) =>
        d.id === doseId ? { ...d, post_dose_relief: relief, relief_recorded_at: now } : d,
      ),
    }));
  };

  const logMeal = ({ slot, food, servings }: { slot: MealSlot; food: FoodItem; servings: number }) => {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const calories = Math.round(food.calories * servings);
    const protein_g = Math.round(food.protein_g * servings * 10) / 10;
    const carbs_g = Math.round(food.carbs_g * servings * 10) / 10;
    const fats_g = Math.round(food.fats_g * servings * 10) / 10;

    setState((prev) => ({
      ...prev,
      meals: [
        ...prev.meals.filter((m) => !(m.meal_date === today && m.meal_slot === slot && m.is_planned_only)),
        {
          id: `meal-${Date.now()}`,
          meal_date: today,
          meal_slot: slot,
          actual_name: `${food.name}${servings !== 1 ? ` × ${servings}` : ''}`,
          servings,
          calories,
          protein_g,
          carbs_g,
          fats_g,
          is_planned_only: false,
          logged_at: now,
        },
      ],
      timeline: [
        ...prev.timeline,
        {
          id: `ev-meal-${Date.now()}`,
          event_type: 'meal',
          title: `${slot.charAt(0).toUpperCase() + slot.slice(1)} · ${food.name}`,
          subtitle: `${protein_g}g protein · ${calories} kcal`,
          occurred_at: now,
          status: 'completed',
          source: 'quick_log',
        },
      ],
    }));
  };

  const updateTimelineStatus = (eventId: string, status: EventStatus) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      timeline: prev.timeline.map((ev) =>
        ev.id === eventId
          ? {
              ...ev,
              status,
              occurred_at: status === 'completed' || status === 'delayed' ? now : ev.occurred_at,
            }
          : ev,
      ),
    }));
  };

  const submitRitual = (checkin: Omit<DailyCheckin, 'id' | 'checkin_date'>) => {
    const today = new Date().toISOString().slice(0, 10);
    const entry: DailyCheckin = {
      ...checkin,
      id: `chk-${Date.now()}`,
      checkin_date: today,
    };
    setState((prev) => ({
      ...prev,
      checkins: [
        ...prev.checkins.filter(
          (c) => !(c.checkin_date === today && c.ritual_type === checkin.ritual_type),
        ),
        entry,
      ],
    }));
  };

  const toggleTaskStatus = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextStatus =
          t.kanban_status === 'completed'
            ? 'todo'
            : t.kanban_status === 'todo'
              ? 'in_progress'
              : 'completed';
        return { ...t, kanban_status: nextStatus };
      }),
    }));
  };

  const addTask = (task: Omit<LicheeTask, 'id'>) => {
    setState((prev) => ({
      ...prev,
      tasks: [{ ...task, id: `task-${Date.now()}` }, ...prev.tasks],
    }));
  };

  const completeTask = (taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, kanban_status: 'completed', reminder_at: undefined } : t,
      ),
    }));
  };

  const setTaskPriority = (taskId: string, priority: TaskPriority) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, priority } : t)),
    }));
  };

  const setTaskReminder = (taskId: string, reminderAt?: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, reminder_at: reminderAt } : t)),
    }));
  };

  const updateTask = (taskId: string, patch: Partial<LicheeTask>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
  };

  const addNote = (title: string, content: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notes: [
        {
          id: `note-${Date.now()}`,
          title: title.trim() || 'Untitled Note',
          content: content.trim(),
          created_at: now,
          updated_at: now,
        },
        ...prev.notes,
      ],
    }));
  };

  const updateNote = (id: string, patch: Partial<LicheeNote>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch, updated_at: now } : n)),
    }));
  };

  const deleteNote = (id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  };

  const addWorkoutSet = (exerciseId: string, reps: number, weight_kg: number) => {
    setState((prev) => ({
      ...prev,
      workout: {
        ...prev.workout,
        exercises: prev.workout.exercises.map((ex) =>
          ex.id === exerciseId
            ? {
                ...ex,
                sets: [
                  ...ex.sets,
                  { set_number: ex.sets.length + 1, reps, weight_kg },
                ],
              }
            : ex,
        ),
      },
    }));
  };

  const completeWorkout = () => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      workout: { ...prev.workout, status: 'completed', ended_at: now },
      timeline: prev.timeline.map((ev) =>
        ev.event_type === 'gym' ? { ...ev, status: 'completed', occurred_at: now } : ev,
      ),
    }));
  };

  const scheduleEvent = (params: {
    title: string;
    subtitle?: string;
    event_type: TimelineEventType;
    scheduled_at: string;
  }) => {
    const evId = `ev-sched-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      timeline: [
        ...prev.timeline,
        {
          id: evId,
          event_type: params.event_type,
          title: params.title,
          subtitle: params.subtitle,
          scheduled_at: params.scheduled_at,
          status: 'not_recorded',
          source: 'manual',
        },
      ],
    }));
  };

  const resetDemoData = () => {
    const fresh = createInitialState();
    setState(fresh);
  };

  const addHaveMoney = (amount: number, note?: string) => {
    if (amount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      haveBalance: Math.round((prev.haveBalance + amount) * 100) / 100,
      moneyTransactions: [
        {
          id: `mtx-${Date.now()}`,
          kind: 'earn',
          amount,
          note: note?.trim() || 'Added to Have',
          created_at: now,
        },
        ...prev.moneyTransactions,
      ],
    }));
  };

  const spendMoney = (amount: number, note?: string, fromHave = true) => {
    if (amount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const deducted = fromHave ? Math.min(amount, prev.haveBalance) : 0;
      const addedDebt = fromHave ? Math.max(0, amount - prev.haveBalance) : amount;
      return {
        ...prev,
        haveBalance: Math.round((prev.haveBalance - deducted) * 100) / 100,
        debtBalance: Math.round((prev.debtBalance + addedDebt) * 100) / 100,
        moneyTransactions: [
          {
            id: `mtx-${Date.now()}`,
            kind: 'spend',
            amount,
            note: note?.trim() || 'Spent',
            created_at: now,
          },
          ...prev.moneyTransactions,
        ],
      };
    });
  };

  const addDebt = (amount: number, note?: string) => {
    if (amount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      debtBalance: Math.round((prev.debtBalance + amount) * 100) / 100,
      moneyTransactions: [
        {
          id: `mtx-${Date.now()}`,
          kind: 'debt_add',
          amount,
          note: note?.trim() || 'Added to Debt',
          created_at: now,
        },
        ...prev.moneyTransactions,
      ],
    }));
  };

  const clearDebtWithHave = (amount: number, note?: string) => {
    if (amount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const clearAmt = Math.min(amount, prev.haveBalance, prev.debtBalance);
      if (clearAmt <= 0) return prev;
      return {
        ...prev,
        haveBalance: Math.round((prev.haveBalance - clearAmt) * 100) / 100,
        debtBalance: Math.round((prev.debtBalance - clearAmt) * 100) / 100,
        moneyTransactions: [
          {
            id: `mtx-${Date.now()}`,
            kind: 'debt_clear',
            amount: clearAmt,
            note: note?.trim() || 'Cleared Debt using Have',
            created_at: now,
          },
          ...prev.moneyTransactions,
        ],
      };
    });
  };

  return (
    <LicheeDataContext.Provider
      value={{
        ...state,
        activeMigraine,
        syncStatus,
        logWater,
        startMigraine,
        updateMigraine,
        advanceMigraineStage,
        applyMigraineHitlAdjustments,
        logMedicationDose,
        addMedication,
        updateMedication,
        recordDoseRelief,
        logMeal,
        updateTimelineStatus,
        scheduleEvent,
        submitRitual,
        toggleTaskStatus,
        completeTask,
        setTaskPriority,
        setTaskReminder,
        updateTask,
        addTask,
        addNote,
        updateNote,
        deleteNote,
        addWorkoutSet,
        completeWorkout,
        addHaveMoney,
        spendMoney,
        addDebt,
        clearDebtWithHave,
        resetDemoData,
      }}
    >
      {children}
    </LicheeDataContext.Provider>
  );
}

export function useLicheeData() {
  const ctx = useContext(LicheeDataContext);
  if (!ctx) {
    throw new Error('useLicheeData must be used within LicheeDataProvider');
  }
  return ctx;
}
