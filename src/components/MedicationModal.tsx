import { useEffect, useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type {
  Medication,
  MedicationCategory,
  MedicationFrequency,
  MedicationSchedulePhase,
} from '@/types/lichee';

function formatPhaseSummary(phases: MedicationSchedulePhase[]): string {
  if (phases.length === 0) return 'As needed';
  return phases
    .map((p) => {
      const doseLabel = p.dose_amount === 0.5 ? '0.5 tab' : `${p.dose_amount} tab`;
      const freqLabel =
        p.frequency === 'daily'
          ? 'daily'
          : p.frequency === 'alternate_days'
            ? 'alternate days'
            : p.frequency === 'every_n_days'
              ? `every ${p.interval_days ?? 3}d`
              : 'as needed';
      const durLabel = p.duration_days ? ` × ${p.duration_days}d` : ' (ongoing)';
      return `${doseLabel} ${freqLabel}${durLabel}`;
    })
    .join(' → ');
}

export function MedicationModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: Medication | null;
  onClose: () => void;
  onSave: (data: Omit<Medication, 'id'>, existingId?: string) => void;
}) {
  const [name, setName] = useState('');
  const [strength, setStrength] = useState('');
  const [category, setCategory] = useState<MedicationCategory>('preventative');
  const [stockRemaining, setStockRemaining] = useState(14);
  const [refillThreshold, setRefillThreshold] = useState(4);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [phases, setPhases] = useState<MedicationSchedulePhase[]>([]);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setStrength(initial.strength);
      setCategory(initial.category);
      setStockRemaining(initial.stock_remaining);
      setRefillThreshold(initial.refill_threshold);
      setStartDate(initial.schedule_start_date ?? new Date().toISOString().slice(0, 10));
      setPhases(
        initial.schedule_phases && initial.schedule_phases.length > 0
          ? initial.schedule_phases
          : [
              {
                id: `ph-${Date.now()}`,
                dose_amount: 1,
                frequency: initial.category === 'rescue' ? 'as_needed' : 'daily',
                duration_days: null,
              },
            ],
      );
    } else {
      setName('');
      setStrength('');
      setCategory('preventative');
      setStockRemaining(14);
      setRefillThreshold(4);
      setStartDate(new Date().toISOString().slice(0, 10));
      setPhases([
        {
          id: `ph-1-${Date.now()}`,
          dose_amount: 0.5,
          frequency: 'daily',
          duration_days: 7,
        },
        {
          id: `ph-2-${Date.now()}`,
          dose_amount: 0.5,
          frequency: 'alternate_days',
          duration_days: null,
        },
      ]);
    }
  }, [open, initial]);

  if (!open) return null;

  const updatePhase = (id: string, patch: Partial<MedicationSchedulePhase>) => {
    setPhases((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const addPhase = () => {
    setPhases((prev) => [
      ...prev,
      {
        id: `ph-${Date.now()}`,
        dose_amount: 1,
        frequency: 'daily',
        duration_days: null,
      },
    ]);
  };

  const removePhase = (id: string) => {
    setPhases((prev) => prev.filter((p) => p.id !== id));
  };

  const applyHalfThenAlternatePreset = () => {
    setPhases([
      { id: `ph-1-${Date.now()}`, dose_amount: 0.5, frequency: 'daily', duration_days: 7 },
      { id: `ph-2-${Date.now()}`, dose_amount: 0.5, frequency: 'alternate_days', duration_days: null },
    ]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        strength: strength.trim() || '1 tab',
        category,
        prescribed_schedule: formatPhaseSummary(phases),
        stock_remaining: stockRemaining,
        refill_threshold: refillThreshold,
        relief_checkin_minutes: initial?.relief_checkin_minutes ?? 60,
        is_active: true,
        schedule_start_date: startDate,
        schedule_phases: phases,
      },
      initial?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="lichee-card w-full max-w-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">
              {initial ? `Edit ${initial.name}` : 'Add Medicine & Schedule'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Configure dosage, stock, and multi-phase schedules (e.g. half daily × 7d → alternate days)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Medicine Name</span>
            <input
              type="text"
              required
              placeholder="e.g. Propranolol LA"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Strength</span>
            <input
              type="text"
              placeholder="e.g. 40 mg"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as MedicationCategory)}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-xs"
            >
              <option value="preventative">Preventative</option>
              <option value="rescue">Rescue (Acute)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Stock (tabs)</span>
            <input
              type="number"
              step="0.5"
              min="0"
              value={stockRemaining}
              onChange={(e) => setStockRemaining(Number(e.target.value) || 0)}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-xs tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Refill Alert ≤</span>
            <input
              type="number"
              step="1"
              min="0"
              value={refillThreshold}
              onChange={(e) => setRefillThreshold(Number(e.target.value) || 0)}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-2 text-xs tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--text-secondary)]">Start Date</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-2 py-2 text-xs tabular-nums"
            />
          </label>
        </div>

        {/* Phased Dosing Schedule Builder */}
        <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">Dosing Phases</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={applyHalfThenAlternatePreset}
                className="text-[11px] text-[var(--accent-sage)] hover:underline cursor-pointer"
              >
                Preset: 0.5 daily (7d) → alternate days
              </button>
              <Button type="button" size="sm" variant="secondary" onClick={addPhase}>
                <Plus className="w-3 h-3" />
                Add Phase
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {phases.map((phase, idx) => (
              <div
                key={phase.id}
                className="lichee-elevated p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
              >
                <span className="sm:col-span-2 text-[var(--text-muted)] font-medium">
                  Phase {idx + 1}
                </span>

                <select
                  value={phase.dose_amount}
                  onChange={(e) => updatePhase(phase.id, { dose_amount: Number(e.target.value) })}
                  className="sm:col-span-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1.5"
                >
                  <option value={0.25}>0.25 (Quarter)</option>
                  <option value={0.5}>0.5 (Half)</option>
                  <option value={1}>1 (Full)</option>
                  <option value={1.5}>1.5 tablets</option>
                  <option value={2}>2 tablets</option>
                </select>

                <select
                  value={phase.frequency}
                  onChange={(e) =>
                    updatePhase(phase.id, { frequency: e.target.value as MedicationFrequency })
                  }
                  className="sm:col-span-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1.5"
                >
                  <option value="daily">Daily</option>
                  <option value="alternate_days">Alternate days</option>
                  <option value="every_n_days">Every N days</option>
                  <option value="as_needed">As needed</option>
                </select>

                <div className="sm:col-span-3 flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    placeholder="Ongoing"
                    value={phase.duration_days ?? ''}
                    onChange={(e) =>
                      updatePhase(phase.id, {
                        duration_days: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="w-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1.5 tabular-nums"
                  />
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">days</span>
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  {phases.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePhase(phase.id)}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                      aria-label="Remove phase"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-[var(--text-secondary)]">
            Preview: <span className="text-[var(--text-primary)]">{formatPhaseSummary(phases)}</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" variant="primary">
            {initial ? 'Save Changes' : 'Add Medicine'}
          </Button>
        </div>
      </form>
    </div>
  );
}
