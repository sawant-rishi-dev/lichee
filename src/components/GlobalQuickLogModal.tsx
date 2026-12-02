import { useEffect, useState } from 'react';
import { X, Droplets, Pill, Utensils, CheckSquare, HeartPulse } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import type { MealSlot } from '@/types/lichee';
import { Button } from '@/components/ui/Button';

type QuickTab = 'water' | 'meds' | 'meal' | 'task' | 'migraine';

export function GlobalQuickLogModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    hydrationMl,
    preferences,
    medications,
    foods,
    tasks,
    activeMigraine,
    logWater,
    logMedicationDose,
    logMeal,
    toggleTaskStatus,
    addTask,
    startMigraine,
  } = useLicheeData();

  const [tab, setTab] = useState<QuickTab>('water');
  const [mealSlot, setMealSlot] = useState<MealSlot>('lunch');
  const [servings, setServings] = useState(1);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const tabs: { id: QuickTab; label: string; icon: typeof Droplets }[] = [
    { id: 'water', label: 'Water', icon: Droplets },
    { id: 'meds', label: 'Meds', icon: Pill },
    { id: 'meal', label: 'Meal', icon: Utensils },
    { id: 'task', label: 'Task', icon: CheckSquare },
    { id: 'migraine', label: 'Migraine', icon: HeartPulse },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <div
        className="lichee-card w-full max-w-lg p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Global Quick-Log</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Record reality in one tap · Esc to close
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            aria-label="Close quick-log"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] pb-3">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--text-muted)]/40'
                    : 'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'water' && (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[var(--text-secondary)]">Today&apos;s hydration</span>
              <span className="text-lg font-semibold tabular-nums">
                {hydrationMl} <span className="text-xs text-[var(--text-muted)]">/ {preferences.hydration_target_ml} ml</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[250, 500, 750].map((ml) => (
                <Button
                  key={ml}
                  variant="secondary"
                  onClick={() => {
                    logWater(ml);
                    onClose();
                  }}
                >
                  +{ml} ml
                </Button>
              ))}
            </div>
          </div>
        )}

        {tab === 'meds' && (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {medications.map((med) => (
              <div
                key={med.id}
                className="lichee-elevated p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium">
                    {med.name} <span className="text-xs text-[var(--text-secondary)]">{med.strength}</span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {med.category === 'preventative' ? 'Preventative' : 'Rescue'} · {med.stock_remaining} left
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={med.category === 'rescue' ? 'amber' : 'primary'}
                  onClick={() => {
                    logMedicationDose(med.id, activeMigraine?.id);
                    onClose();
                  }}
                >
                  Log Dose
                </Button>
              </div>
            ))}
          </div>
        )}

        {tab === 'meal' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {(['breakfast', 'lunch', 'dinner', 'snacks'] as MealSlot[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setMealSlot(s)}
                    className={`px-2.5 py-1 rounded-md text-xs capitalize cursor-pointer border ${
                      mealSlot === s
                        ? 'bg-[var(--accent-sage-dim)] text-[var(--accent-sage)] border-[var(--accent-sage)]/30'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <span>Servings:</span>
                <input
                  type="number"
                  min={0.5}
                  max={5}
                  step={0.5}
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value) || 1)}
                  className="w-14 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md px-2 py-1 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
              {foods.map((food) => (
                <button
                  key={food.id}
                  onClick={() => {
                    logMeal({ slot: mealSlot, food, servings });
                    onClose();
                  }}
                  className="lichee-elevated p-2.5 text-left hover:border-[var(--accent-sage)]/40 cursor-pointer"
                >
                  <div className="text-xs font-medium">{food.name}</div>
                  <div className="text-[11px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                    {Math.round(food.protein_g * servings)}g P · {Math.round(food.calories * servings)} kcal
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'task' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickTaskTitle.trim()) return;
                addTask({
                  workspace: 'Personal',
                  title: quickTaskTitle.trim(),
                  kanban_status: 'todo',
                  priority: 'medium',
                  subtasks: [],
                });
                setQuickTaskTitle('');
                onClose();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Quick add a task..."
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                className="flex-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-1.5 text-xs"
              />
              <Button type="submit" size="sm" variant="primary">
                Add Task
              </Button>
            </form>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {tasks.filter((t) => t.kanban_status !== 'completed').map((task) => (
                <div
                  key={task.id}
                  className="lichee-elevated p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-medium">{task.title}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {task.workspace} · {task.kanban_status.replace('_', ' ')}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      toggleTaskStatus(task.id);
                      onClose();
                    }}
                  >
                    Advance
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'migraine' && (
          <div className="space-y-3">
            <p className="text-xs text-[var(--text-secondary)]">
              One-tap start records <code className="text-[var(--text-primary)]">started_at = now()</code> immediately.
              You can add pain intensity, symptoms, and triggers later when you feel up to it.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="amber"
                size="lg"
                onClick={() => {
                  startMigraine('warning');
                  onClose();
                }}
              >
                Warning (Prodrome)
              </Button>
              <Button
                variant="rose"
                size="lg"
                onClick={() => {
                  startMigraine('active');
                  onClose();
                }}
              >
                Active Attack Now
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
