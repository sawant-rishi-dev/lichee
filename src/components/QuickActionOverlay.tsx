import { useState } from 'react';
import { Activity, Droplets, HeartPulse, Pill, ArrowLeft, Check } from 'lucide-react';
import { useThemeStimulus } from '@/context/ThemeStimulusContext';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';

export function QuickActionOverlay({ onOpenCheckIn }: { onOpenCheckIn: () => void }) {
  const { setStimulusMode } = useThemeStimulus();
  const { activeMigraine, startMigraine, medications, logMedicationDose, logWater, hydrationMl } =
    useLicheeData();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pickingMed, setPickingMed] = useState(false);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2200);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between p-5 sm:p-8 max-w-2xl mx-auto">
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <div>
          <span className="text-sm font-semibold tracking-tight">Lichee</span>
          <span className="ml-2 text-xs text-[var(--text-muted)]">Quick-Action Mode</span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => setStimulusMode('low_stimulus')}>
            Low-Stimulus
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setStimulusMode('normal')}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Normal View
          </Button>
        </div>
      </header>

      <main className="my-auto py-8 space-y-4">
        {feedback && (
          <div className="lichee-card px-4 py-2.5 flex items-center gap-2 text-sm text-[var(--accent-sage)]">
            <Check className="w-4 h-4" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => {
              if (!activeMigraine) {
                startMigraine('active');
                flash('Migraine started at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
              } else {
                flash(`Episode active (${activeMigraine.stage})`);
              }
            }}
            className="lichee-card p-6 text-left hover:border-[var(--accent-rose)]/50 cursor-pointer flex flex-col justify-between min-h-[140px]"
          >
            <HeartPulse className="w-7 h-7 text-[var(--accent-rose)]" />
            <div>
              <div className="text-lg font-medium">
                {activeMigraine ? 'Migraine Active' : 'Migraine Started'}
              </div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                {activeMigraine ? `Stage: ${activeMigraine.stage}` : 'Tap to timestamp onset now'}
              </div>
            </div>
          </button>

          <button
            onClick={() => setPickingMed((v) => !v)}
            className="lichee-card p-6 text-left hover:border-[var(--accent-amber)]/50 cursor-pointer flex flex-col justify-between min-h-[140px]"
          >
            <Pill className="w-7 h-7 text-[var(--accent-amber)]" />
            <div>
              <div className="text-lg font-medium">Medicine Taken</div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                Log preventative or rescue dose
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              logWater(250);
              flash(`Logged +250 ml (${hydrationMl + 250} ml today)`);
            }}
            className="lichee-card p-6 text-left hover:border-[var(--accent-sage)]/50 cursor-pointer flex flex-col justify-between min-h-[140px]"
          >
            <Droplets className="w-7 h-7 text-[var(--accent-sage)]" />
            <div>
              <div className="text-lg font-medium">Log Water +250ml</div>
              <div className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
                Today: {hydrationMl} ml
              </div>
            </div>
          </button>

          <button
            onClick={onOpenCheckIn}
            className="lichee-card p-6 text-left hover:border-[var(--text-muted)] cursor-pointer flex flex-col justify-between min-h-[140px]"
          >
            <Activity className="w-7 h-7 text-[var(--text-secondary)]" />
            <div>
              <div className="text-lg font-medium">Quick Check-In</div>
              <div className="text-xs text-[var(--text-secondary)] mt-1">
                15-sec energy & warning check
              </div>
            </div>
          </button>
        </div>

        {pickingMed && (
          <div className="lichee-card p-4 space-y-2">
            <div className="text-xs text-[var(--text-secondary)]">Select medication taken now:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {medications.map((med) => (
                <Button
                  key={med.id}
                  variant="secondary"
                  className="justify-between"
                  onClick={() => {
                    logMedicationDose(med.id, activeMigraine?.id);
                    setPickingMed(false);
                    flash(`Logged ${med.name} ${med.strength}`);
                  }}
                >
                  <span>{med.name} {med.strength}</span>
                  <span className="text-xs text-[var(--text-muted)]">{med.category}</span>
                </Button>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="text-center text-xs text-[var(--text-muted)] pt-4 border-t border-[var(--border-subtle)]">
        Less life management, more life awareness.
      </footer>
    </div>
  );
}
