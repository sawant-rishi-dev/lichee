import { useState } from 'react';
import { Dumbbell, Check, Plus } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const WEEKLY_SPLIT = [
  { day: 'Mon', split: 'Push' },
  { day: 'Tue', split: 'Pull' },
  { day: 'Wed', split: 'Legs' },
  { day: 'Thu', split: 'Rest' },
  { day: 'Fri', split: 'Push' },
  { day: 'Sat', split: 'Pull' },
  { day: 'Sun', split: 'Rest' },
];

export function FitnessPage() {
  const { workout, addWorkoutSet, completeWorkout } = useLicheeData();
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(25);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Fitness · Gym Companion</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Weekly split &amp; calm active workout logger
          </p>
        </div>
        {workout.status !== 'completed' ? (
          <Button size="sm" variant="primary" onClick={completeWorkout}>
            <Check className="w-3.5 h-3.5" />
            Finish {workout.split_name}
          </Button>
        ) : (
          <Badge tone="sage">Session Completed</Badge>
        )}
      </div>

      {/* Weekly Split */}
      <section className="lichee-card p-4">
        <div className="text-xs text-[var(--text-muted)] mb-2.5">Weekly Split</div>
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKLY_SPLIT.map((d) => (
            <div key={d.day} className="lichee-elevated p-2">
              <div className="text-[11px] text-[var(--text-muted)]">{d.day}</div>
              <div className="text-xs font-medium mt-0.5">{d.split}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Active Workout Exercises */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-[var(--accent-sage)]" />
            Today: {workout.split_name}
          </h2>
          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1">
              <span className="text-[var(--text-muted)]">Reps</span>
              <input
                type="number"
                value={reps}
                onChange={(e) => setReps(Number(e.target.value) || 1)}
                className="w-14 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-2 py-1 tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1">
              <span className="text-[var(--text-muted)]">kg</span>
              <input
                type="number"
                step="2.5"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value) || 0)}
                className="w-16 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded px-2 py-1 tabular-nums"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {workout.exercises.map((ex) => (
            <div key={ex.id} className="lichee-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{ex.name}</span>
                <Button size="sm" variant="secondary" onClick={() => addWorkoutSet(ex.id, reps, weight)}>
                  <Plus className="w-3.5 h-3.5" />
                  Add Set
                </Button>
              </div>
              <div className="space-y-1 text-xs">
                {ex.sets.map((s) => (
                  <div key={s.set_number} className="lichee-elevated px-3 py-1.5 flex justify-between tabular-nums">
                    <span className="text-[var(--text-muted)]">Set {s.set_number}</span>
                    <span>
                      {s.reps} reps × {s.weight_kg} kg
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
