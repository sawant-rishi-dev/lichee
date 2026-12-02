import { useState } from 'react';
import { ShieldAlert, Check } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function MigraineHitlBanner() {
  const { activeMigraine, applyMigraineHitlAdjustments, updateMigraine } = useLicheeData();
  const [shiftGym, setShiftGym] = useState(true);
  const [deferTasks, setDeferTasks] = useState(true);
  const [enableLowStimulus, setEnableLowStimulus] = useState(true);

  if (!activeMigraine || activeMigraine.hitl_reviewed) return null;

  return (
    <div className="lichee-card border-[var(--accent-amber)]/35 p-4 mb-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
          <div>
            <div className="text-sm font-medium flex items-center gap-2">
              Migraine Mode · Review &amp; Approve Suggestions
              <Badge tone="amber">{activeMigraine.stage}</Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Lichee never changes your schedule silently. Choose what to adjust right now:
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <label className="lichee-elevated p-2.5 flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={shiftGym}
            onChange={(e) => setShiftGym(e.target.checked)}
            className="accent-[var(--accent-sage)]"
          />
          <span>Shift today&apos;s gym session</span>
        </label>
        <label className="lichee-elevated p-2.5 flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={deferTasks}
            onChange={(e) => setDeferTasks(e.target.checked)}
            className="accent-[var(--accent-sage)]"
          />
          <span>Defer non-urgent tasks</span>
        </label>
        <label className="lichee-elevated p-2.5 flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={enableLowStimulus}
            onChange={(e) => setEnableLowStimulus(e.target.checked)}
            className="accent-[var(--accent-sage)]"
          />
          <span>Switch to Low-Stimulus UI</span>
        </label>
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => updateMigraine(activeMigraine.id, { hitl_reviewed: true })}
        >
          Keep Schedule As-Is
        </Button>
        <Button
          size="sm"
          variant="amber"
          onClick={() =>
            applyMigraineHitlAdjustments(activeMigraine.id, {
              shiftGym,
              deferTasks,
              enableLowStimulus,
            })
          }
        >
          <Check className="w-3.5 h-3.5" />
          Approve Selected
        </Button>
      </div>
    </div>
  );
}
