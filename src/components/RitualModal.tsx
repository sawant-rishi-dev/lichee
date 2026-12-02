import { useState } from 'react';
import { X, Sun, Moon } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';

const WARNING_SIGNS = ['Neck stiffness', 'Yawning', 'Light sensitivity', 'Brain fog', 'Visual aura'];

export function RitualModal({
  type,
  onClose,
}: {
  type: 'morning_boot' | 'evening_shutdown' | null;
  onClose: () => void;
}) {
  const { submitRitual } = useLicheeData();
  const [sleepHours, setSleepHours] = useState(7.5);
  const [sleepQuality, setSleepQuality] = useState(4);
  const [energy, setEnergy] = useState(4);
  const [stress, setStress] = useState(2);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [workoutStatus, setWorkoutStatus] = useState('Completed');
  const [migraineCheck, setMigraineCheck] = useState('Clear');

  if (!type) return null;

  const toggleWarning = (w: string) => {
    setWarnings((prev) => (prev.includes(w) ? prev.filter((x) => x !== w) : [...prev, w]));
  };

  const handleSave = (skipped = false) => {
    submitRitual({
      ritual_type: type,
      sleep_duration_hours: type === 'morning_boot' ? sleepHours : undefined,
      sleep_quality: type === 'morning_boot' ? sleepQuality : undefined,
      energy_level: energy,
      stress_level: type === 'evening_shutdown' ? stress : undefined,
      early_warning_signs: type === 'morning_boot' ? warnings : [],
      workout_status: type === 'evening_shutdown' ? workoutStatus : undefined,
      migraine_check: type === 'evening_shutdown' ? migraineCheck : undefined,
      skipped,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={onClose}>
      <div className="lichee-card w-full max-w-md p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {type === 'morning_boot' ? (
              <Sun className="w-4 h-4 text-[var(--accent-amber)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--accent-sage)]" />
            )}
            <h2 className="text-base font-semibold">
              {type === 'morning_boot' ? 'Morning Boot (15s)' : 'Evening Shutdown (15s)'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {type === 'morning_boot' ? (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[var(--text-secondary)]">Sleep duration (hrs)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="14"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(Number(e.target.value))}
                  className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-sm tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-secondary)]">Sleep quality (1–5)</span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={sleepQuality}
                  onChange={(e) => setSleepQuality(Number(e.target.value))}
                  className="w-full accent-[var(--accent-sage)] mt-2"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[var(--text-secondary)]">Morning energy ({energy}/5)</span>
              <input
                type="range"
                min="1"
                max="5"
                value={energy}
                onChange={(e) => setEnergy(Number(e.target.value))}
                className="w-full accent-[var(--accent-sage)]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-[var(--text-secondary)]">Any early warning signs?</span>
              <div className="flex flex-wrap gap-1.5">
                {WARNING_SIGNS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => toggleWarning(w)}
                    className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                      warnings.includes(w)
                        ? 'bg-[var(--accent-amber-dim)] text-[var(--accent-amber)] border-[var(--accent-amber)]/35'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[var(--text-secondary)]">Energy ({energy}/5)</span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={energy}
                  onChange={(e) => setEnergy(Number(e.target.value))}
                  className="w-full accent-[var(--accent-sage)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[var(--text-secondary)]">Stress ({stress}/5)</span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={stress}
                  onChange={(e) => setStress(Number(e.target.value))}
                  className="w-full accent-[var(--accent-amber)]"
                />
              </label>
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-secondary)]">Workout status</span>
              <div className="flex gap-1.5">
                {['Completed', 'Rest Day', 'Deferred'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setWorkoutStatus(st)}
                    className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                      workoutStatus === st
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--text-muted)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[var(--text-secondary)]">Migraine check</span>
              <div className="flex gap-1.5">
                {['Clear', 'Mild prodrome', 'Active'].map((mc) => (
                  <button
                    key={mc}
                    type="button"
                    onClick={() => setMigraineCheck(mc)}
                    className={`px-2.5 py-1 rounded-md border cursor-pointer ${
                      migraineCheck === mc
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--text-muted)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {mc}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
          <Button size="sm" variant="ghost" onClick={() => handleSave(true)}>
            Skip Today
          </Button>
          <Button size="sm" variant="primary" onClick={() => handleSave(false)}>
            Save Check-In
          </Button>
        </div>
      </div>
    </div>
  );
}
