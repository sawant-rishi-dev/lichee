import { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, Check, Sun, Moon, X, Wallet, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TaskPopOutModal } from '@/components/TaskPopOutModal';
import type { LicheeTask, TaskPriority } from '@/types/lichee';

const PRIORITY_RANK: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const PRIORITY_TONE: Record<TaskPriority, 'rose' | 'amber' | 'sage' | 'neutral'> = {
  urgent: 'rose',
  high: 'amber',
  medium: 'sage',
  low: 'neutral',
};

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export function MyDayPage({
  onOpenRitual,
}: {
  onOpenRitual: (type: 'morning_boot' | 'evening_shutdown') => void;
}) {
  const {
    tasks,
    checkins,
    haveBalance,
    debtBalance,
    completeTask,
    setTaskPriority,
    setTaskReminder,
  } = useLicheeData();

  const totalMoneyPool = haveBalance + debtBalance;
  const havePct = totalMoneyPool > 0 ? Math.round((haveBalance / totalMoneyPool) * 100) : 50;

  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [customTime, setCustomTime] = useState('09:00');
  const [ringingTask, setRingingTask] = useState<LicheeTask | null>(null);
  const [popOutTaskId, setPopOutTaskId] = useState<string | null>(null);

  const popOutTask = tasks.find((t) => t.id === popOutTaskId) ?? null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const morningDone = checkins.some((c) => c.checkin_date === todayKey && c.ritual_type === 'morning_boot');
  const eveningDone = checkins.some((c) => c.checkin_date === todayKey && c.ritual_type === 'evening_shutdown');

  // Active tasks sorted by priority (urgent -> high -> medium -> low)
  const prioritizedTasks = useMemo(() => {
    return tasks
      .filter((t) => t.kanban_status !== 'completed')
      .slice()
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  }, [tasks]);

  // Check every 10 seconds if any task reminder alarm is due
  useEffect(() => {
    const checkAlarms = () => {
      const now = Date.now();
      const due = tasks.find(
        (t) =>
          t.kanban_status !== 'completed' &&
          t.reminder_at &&
          new Date(t.reminder_at).getTime() <= now,
      );
      if (due) {
        setRingingTask(due);
        playGentleChime();
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`Lichee Reminder: ${due.title}`, {
            body: `Priority: ${due.priority} · ${due.workspace}`,
          });
        }
        // Clear reminder_at once triggered so it doesn't loop
        setTaskReminder(due.id, undefined);
      }
    };

    checkAlarms();
    const timer = window.setInterval(checkAlarms, 10000);
    return () => window.clearInterval(timer);
  }, [tasks, setTaskReminder]);

  const scheduleRelativeReminder = (taskId: string, minutesFromNow: number) => {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
    const target = new Date(Date.now() + minutesFromNow * 60 * 1000).toISOString();
    setTaskReminder(taskId, target);
    setEditingReminderId(null);
  };

  const scheduleClockReminder = (taskId: string) => {
    if (!customTime) return;
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission();
    }
    const [hh, mm] = customTime.split(':').map(Number);
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    if (d.getTime() <= Date.now()) {
      d.setDate(d.getDate() + 1);
    }
    setTaskReminder(taskId, d.toISOString());
    setEditingReminderId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">My Day · Priority Tasks</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Highest priority tasks stay at the top
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => onOpenRitual('morning_boot')}>
            <Sun className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            {morningDone ? 'Morning Boot ✓' : 'Morning Boot'}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onOpenRitual('evening_shutdown')}>
            <Moon className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
            {eveningDone ? 'Evening Shutdown ✓' : 'Evening Shutdown'}
          </Button>
        </div>
      </div>

      {/* Ringing Alarm Banner */}
      {ringingTask && (
        <div className="lichee-card border-[var(--accent-amber)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BellRing className="w-5 h-5 text-[var(--accent-amber)] shrink-0" />
            <div>
              <div className="text-sm font-semibold">Reminder Alarm · {ringingTask.title}</div>
              <div className="text-xs text-[var(--text-secondary)]">
                {ringingTask.workspace} · Priority: {ringingTask.priority}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                completeTask(ringingTask.id);
                setRingingTask(null);
              }}
            >
              <Check className="w-3.5 h-3.5" />
              Done
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRingingTask(null)}>
              <X className="w-3.5 h-3.5" />
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Have vs Debt Strip */}
      <section className="lichee-card p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Wallet className="w-4 h-4 text-[var(--text-secondary)]" />
            <span>Have vs. Debt</span>
          </div>
          <Link
            to="/money"
            className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Open Money <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="flex items-baseline justify-between text-sm tabular-nums">
          <span className="font-semibold text-[var(--accent-sage)]">
            Have: ₹{haveBalance.toLocaleString()}
          </span>
          <span className="font-semibold text-[var(--accent-rose)]">
            Debt: ₹{debtBalance.toLocaleString()}
          </span>
        </div>
        <div className="h-2 rounded-full bg-[var(--accent-rose)]/70 overflow-hidden">
          <div className="h-full bg-[var(--accent-sage)]" style={{ width: `${havePct}%` }} />
        </div>
      </section>

      {/* Big Priority Task Blocks */}
      {prioritizedTasks.length === 0 ? (
        <div className="lichee-card p-8 text-center text-sm text-[var(--text-secondary)]">
          All tasks are completed. Add new ones in Tasks or via Quick Log (⌘K).
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {prioritizedTasks.map((task) => {
            const isEditingReminder = editingReminderId === task.id;
            return (
              <div
                key={task.id}
                className="lichee-card p-6 flex flex-col justify-between gap-5 min-h-[175px]"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone={PRIORITY_TONE[task.priority]} className="uppercase">
                        {task.priority}
                      </Badge>
                      <Badge tone="neutral">{task.workspace}</Badge>
                    </div>
                    <select
                      value={task.priority}
                      onChange={(e) => setTaskPriority(task.id, e.target.value as TaskPriority)}
                      className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md px-2 py-1 text-xs capitalize cursor-pointer"
                      aria-label={`Priority for ${task.title}`}
                    >
                      <option value="urgent">Urgent</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPopOutTaskId(task.id)}
                    className="text-left w-full cursor-pointer hover:text-[var(--accent-sage)]"
                  >
                    <h2 className="text-lg font-semibold leading-snug">{task.title}</h2>
                    {task.description && (
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 mt-1">
                        {task.description}
                      </p>
                    )}
                  </button>

                  {task.reminder_at && (
                    <div className="text-xs text-[var(--accent-amber)] flex items-center gap-1.5 tabular-nums">
                      <BellRing className="w-3.5 h-3.5" />
                      Alarm set for{' '}
                      {new Date(task.reminder_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {isEditingReminder && (
                    <div className="lichee-elevated p-3 space-y-2.5 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {[15, 30, 60].map((mins) => (
                          <Button
                            key={mins}
                            size="sm"
                            variant="secondary"
                            onClick={() => scheduleRelativeReminder(task.id, mins)}
                          >
                            +{mins}m
                          </Button>
                        ))}
                        {task.reminder_at && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setTaskReminder(task.id, undefined);
                              setEditingReminderId(null);
                            }}
                          >
                            Clear
                          </Button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={customTime}
                          onChange={(e) => setCustomTime(e.target.value)}
                          className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-md px-2 py-1 text-xs tabular-nums"
                        />
                        <Button
                          size="sm"
                          variant="amber"
                          onClick={() => scheduleClockReminder(task.id)}
                        >
                          Set Alarm
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Two Big Action Buttons: Done & Reminder */}
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      size="lg"
                      variant="primary"
                      onClick={() => completeTask(task.id)}
                    >
                      <Check className="w-4 h-4" />
                      Done
                    </Button>
                    <Button
                      size="lg"
                      variant="amber"
                      onClick={() =>
                        setEditingReminderId(isEditingReminder ? null : task.id)
                      }
                    >
                      <Bell className="w-4 h-4" />
                      Reminder
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskPopOutModal task={popOutTask} onClose={() => setPopOutTaskId(null)} />
    </div>
  );
}
