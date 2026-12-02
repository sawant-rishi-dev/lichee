import { useState } from 'react';
import { HeartPulse, Pill, AlertTriangle, Check, Plus, Pencil } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { MedicationModal } from '@/components/MedicationModal';
import type { Medication, MigraineStage } from '@/types/lichee';

const STAGES: { id: MigraineStage; label: string }[] = [
  { id: 'warning', label: '1. Warning (Prodrome)' },
  { id: 'active', label: '2. Active Attack' },
  { id: 'recovering', label: '3. Recovering (Postdrome)' },
  { id: 'resolved', label: '4. Resolved' },
];

const SYMPTOMS = ['Aura', 'Nausea', 'Light sensitivity', 'Sound sensitivity', 'Neck stiffness'];
const TRIGGERS = ['Late meal', 'Low hydration', 'Sleep < 6.5h', 'Screen glare', 'Weather shift'];

export function HealthPage() {
  const {
    migraines,
    activeMigraine,
    medications,
    doses,
    startMigraine,
    updateMigraine,
    advanceMigraineStage,
    logMedicationDose,
    addMedication,
    updateMedication,
    recordDoseRelief,
  } = useLicheeData();

  const [painInput, setPainInput] = useState<number>(activeMigraine?.pain_intensity ?? 5);
  const [medModalOpen, setMedModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medication | null>(null);

  const preventative = medications.filter((m) => m.category === 'preventative');
  const rescue = medications.filter((m) => m.category === 'rescue');

  const last30DaysRescueCount = doses.filter(
    (d) => d.category === 'rescue' && Date.now() - new Date(d.taken_at).getTime() <= 30 * 86400 * 1000,
  ).length;

  const toggleTag = (field: 'symptoms' | 'suspected_triggers', value: string) => {
    if (!activeMigraine) return;
    const current = activeMigraine[field];
    const next = current.includes(value) ? current.filter((x) => x !== value) : [...current, value];
    updateMigraine(activeMigraine.id, { [field]: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Health · Migraine &amp; Medication Centre</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            4-stage migraine lifecycle &amp; strictly separated Preventative vs. Rescue medication tracking
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setEditingMed(null);
              setMedModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Medicine
          </Button>
          {!activeMigraine && (
            <>
              <Button variant="amber" size="sm" onClick={() => startMigraine('warning')}>
                Log Warning (Prodrome)
              </Button>
              <Button variant="rose" size="sm" onClick={() => startMigraine('active')}>
                <HeartPulse className="w-3.5 h-3.5" />
                Migraine Started Now
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Active Episode Lifecycle Card */}
      {activeMigraine ? (
        <section className="lichee-card p-5 space-y-4 border-[var(--accent-rose)]/35">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold flex items-center gap-2">
                Active Episode
                <Badge tone="rose">{activeMigraine.stage}</Badge>
              </div>
              <div className="text-xs text-[var(--text-secondary)] tabular-nums mt-0.5">
                Started at {new Date(activeMigraine.started_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
              </div>
            </div>
          </div>

          {/* 4-Stage Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STAGES.map((st) => {
              const isCurrent = activeMigraine.stage === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => advanceMigraineStage(activeMigraine.id, st.id)}
                  className={`p-2.5 rounded-lg border text-xs text-left cursor-pointer ${
                    isCurrent
                      ? 'bg-[var(--accent-amber-dim)] border-[var(--accent-amber)]/45 text-[var(--accent-amber)] font-medium'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {/* Optional Pain, Symptoms, Triggers */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[var(--text-secondary)]">Pain Intensity</span>
                <span className="tabular-nums font-medium">{painInput}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={painInput}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setPainInput(val);
                  updateMigraine(activeMigraine.id, { pain_intensity: val });
                }}
                className="w-full accent-[var(--accent-rose)]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-[var(--text-secondary)]">Symptoms</div>
              <div className="flex flex-wrap gap-1">
                {SYMPTOMS.map((s) => (
                  <button
                    key={s}
                    onClick={() => toggleTag('symptoms', s)}
                    className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                      activeMigraine.symptoms.includes(s)
                        ? 'bg-[var(--accent-rose-dim)] text-[var(--accent-rose)] border-[var(--accent-rose)]/35'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs text-[var(--text-secondary)]">Suspected Triggers</div>
              <div className="flex flex-wrap gap-1">
                {TRIGGERS.map((t) => (
                  <button
                    key={t}
                    onClick={() => toggleTag('suspected_triggers', t)}
                    className={`px-2 py-0.5 rounded text-[11px] border cursor-pointer ${
                      activeMigraine.suspected_triggers.includes(t)
                        ? 'bg-[var(--accent-amber-dim)] text-[var(--accent-amber)] border-[var(--accent-amber)]/35'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="lichee-card p-4 flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>No active migraine episode right now.</span>
          <span className="tabular-nums">{migraines.length} recorded episode(s) in history</span>
        </div>
      )}

      {/* Medications: Preventative vs Rescue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="lichee-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Pill className="w-4 h-4 text-[var(--accent-sage)]" />
              Preventative Medications
            </h2>
            <Badge tone="sage">Baseline</Badge>
          </div>
          <div className="space-y-2">
            {preventative.map((med) => {
              const lowStock = med.stock_remaining <= med.refill_threshold;
              return (
                <div key={med.id} className="lichee-elevated p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium">
                      {med.name} <span className="text-xs text-[var(--text-secondary)]">{med.strength}</span>
                    </div>
                    <div className="text-xs text-[var(--text-muted)] flex items-center gap-2 mt-0.5">
                      <span>{med.prescribed_schedule}</span>
                      <span>·</span>
                      <span className={lowStock ? 'text-[var(--accent-amber)] font-medium' : ''}>
                        {med.stock_remaining} left {lowStock && '(Refill soon)'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingMed(med);
                        setMedModalOpen(true);
                      }}
                      aria-label={`Edit ${med.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="primary" onClick={() => logMedicationDose(med.id)}>
                      Take Dose
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lichee-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--accent-amber)]" />
              Rescue (Acute) Medications
            </h2>
            <Badge tone="amber" className="tabular-nums">
              {last30DaysRescueCount} acute doses / 30d
            </Badge>
          </div>
          <div className="space-y-2">
            {rescue.map((med) => (
              <div key={med.id} className="lichee-elevated p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium">
                    {med.name} <span className="text-xs text-[var(--text-secondary)]">{med.strength}</span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {med.prescribed_schedule} · {med.stock_remaining} left
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingMed(med);
                      setMedModalOpen(true);
                    }}
                    aria-label={`Edit ${med.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="amber"
                    onClick={() => logMedicationDose(med.id, activeMigraine?.id)}
                  >
                    Log Rescue
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Observational tracking only — Lichee never recommends dosage changes.
          </p>
        </section>
      </div>

      {/* Recent Doses & Post-Dose Relief */}
      <section className="lichee-card p-4 space-y-3">
        <h2 className="text-sm font-semibold">Recent Medication Doses &amp; Post-Dose Relief</h2>
        <div className="divide-y divide-[var(--border-subtle)]">
          {doses.slice(0, 6).map((dose) => (
            <div key={dose.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-medium text-sm">{dose.medication_name}</span>
                <span className="ml-2 text-[var(--text-muted)] tabular-nums">
                  {new Date(dose.taken_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>
              {dose.post_dose_relief ? (
                <Badge tone="sage">
                  <Check className="w-3 h-3" /> Relief: {dose.post_dose_relief}/10
                </Badge>
              ) : (
                <div className="flex items-center gap-1">
                  <span className="text-[var(--text-muted)] mr-1">Rate relief:</span>
                  {[3, 6, 8, 10].map((score) => (
                    <button
                      key={score}
                      onClick={() => recordDoseRelief(dose.id, score)}
                      className="px-2 py-0.5 rounded border border-[var(--border-subtle)] hover:border-[var(--accent-sage)] cursor-pointer tabular-nums"
                    >
                      {score}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <MedicationModal
        open={medModalOpen}
        initial={editingMed}
        onClose={() => setMedModalOpen(false)}
        onSave={(data, existingId) => {
          if (existingId) {
            updateMedication(existingId, data);
          } else {
            addMedication(data);
          }
        }}
      />
    </div>
  );
}
