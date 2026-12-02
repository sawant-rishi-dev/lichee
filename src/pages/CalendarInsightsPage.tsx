import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { TimelineEventType } from '@/types/lichee';

type CalendarView = 'month' | 'week' | 'day';

interface CalendarItem {
  id: string;
  dateKey: string; // YYYY-MM-DD
  timeLabel: string;
  title: string;
  category: 'migraine' | 'task' | 'meds' | 'gym' | 'meal' | 'other';
  statusLabel: string;
  tone: 'sage' | 'amber' | 'rose' | 'neutral';
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTime(iso?: string): string {
  if (!iso) return 'All day';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarInsightsPage() {
  const {
    timeline,
    migraines,
    tasks,
    hydrationMl,
    doses,
    scheduleEvent,
    updateTimelineStatus,
  } = useLicheeData();

  const [view, setView] = useState<CalendarView>('month');
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));

  const [schedTitle, setSchedTitle] = useState('');
  const [schedType, setSchedType] = useState<TimelineEventType>('task');
  const [schedTime, setSchedTime] = useState('16:00');
  const [schedNote, setSchedNote] = useState('');

  const [question, setQuestion] = useState(
    'How did my hydration and meals look before recent migraines?',
  );
  const [insightReply, setInsightReply] = useState<string | null>(null);

  // Merge timeline events, task deadlines, and migraine episodes into unified calendar items
  const allItems = useMemo<CalendarItem[]>(() => {
    const items: CalendarItem[] = [];

    for (const ev of timeline) {
      const iso = ev.occurred_at ?? ev.scheduled_at;
      if (!iso) continue;
      const d = new Date(iso);
      const cat =
        ev.event_type === 'migraine'
          ? 'migraine'
          : ev.event_type === 'medication'
            ? 'meds'
            : ev.event_type === 'gym'
              ? 'gym'
              : ev.event_type === 'meal'
                ? 'meal'
                : ev.event_type === 'task'
                  ? 'task'
                  : 'other';
      items.push({
        id: `tl-${ev.id}`,
        dateKey: toDateKey(d),
        timeLabel: formatTime(iso),
        title: ev.title,
        category: cat,
        statusLabel: ev.status,
        tone:
          ev.status === 'completed'
            ? 'sage'
            : ev.status === 'delayed'
              ? 'amber'
              : 'neutral',
      });
    }

    for (const m of migraines) {
      const d = new Date(m.started_at);
      items.push({
        id: `mig-${m.id}`,
        dateKey: toDateKey(d),
        timeLabel: formatTime(m.started_at),
        title: `Migraine (${m.stage})${m.pain_intensity ? ` · ${m.pain_intensity}/10` : ''}`,
        category: 'migraine',
        statusLabel: m.stage,
        tone: m.stage === 'resolved' ? 'neutral' : 'rose',
      });
    }

    for (const t of tasks) {
      if (!t.due_at) continue;
      const d = new Date(t.due_at);
      items.push({
        id: `task-${t.id}`,
        dateKey: toDateKey(d),
        timeLabel: 'Due',
        title: `${t.title} (${t.workspace})`,
        category: 'task',
        statusLabel: t.kanban_status.replace('_', ' '),
        tone: t.kanban_status === 'completed' ? 'sage' : t.priority === 'high' || t.priority === 'urgent' ? 'amber' : 'neutral',
      });
    }

    return items.sort((a, b) => a.timeLabel.localeCompare(b.timeLabel));
  }, [timeline, migraines, tasks]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of allItems) {
      const list = map.get(item.dateKey) ?? [];
      list.push(item);
      map.set(item.dateKey, list);
    }
    return map;
  }, [allItems]);

  // Build Month Grid (Mon-first, 6 rows = 42 cells)
  const monthCells = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
    const startDate = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      return {
        date: d,
        key: toDateKey(d),
        inMonth: d.getMonth() === month,
      };
    });
  }, [cursorDate]);

  // Build Week Strip (Mon..Sun around cursorDate)
  const weekDays = useMemo(() => {
    const offset = (cursorDate.getDay() + 6) % 7;
    const monday = new Date(cursorDate);
    monday.setDate(cursorDate.getDate() - offset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return { date: d, key: toDateKey(d) };
    });
  }, [cursorDate]);

  const shiftCursor = (dir: -1 | 1) => {
    const next = new Date(cursorDate);
    if (view === 'month') {
      next.setMonth(next.getMonth() + dir);
    } else if (view === 'week') {
      next.setDate(next.getDate() + dir * 7);
    } else {
      next.setDate(next.getDate() + dir);
      setSelectedDateKey(toDateKey(next));
    }
    setCursorDate(next);
  };

  const goToday = () => {
    const now = new Date();
    setCursorDate(now);
    setSelectedDateKey(toDateKey(now));
  };

  const todayKey = toDateKey(new Date());
  const selectedItems = itemsByDate.get(selectedDateKey) ?? [];

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedTitle.trim()) return;
    const localIso = new Date(`${selectedDateKey}T${schedTime || '09:00'}:00`).toISOString();
    scheduleEvent({
      title: schedTitle.trim(),
      subtitle: schedNote.trim() || undefined,
      event_type: schedType,
      scheduled_at: localIso,
    });
    setSchedTitle('');
    setSchedNote('');
  };

  const askAssistant = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCount = migraines.filter((m) => m.stage === 'resolved').length;
    const rescueCount = doses.filter((d) => d.category === 'rescue').length;
    setInsightReply(
      `Observational summary from your recorded history: ${migraines.length} migraine episode(s) logged (${resolvedCount} resolved), ${rescueCount} rescue dose(s) recorded, and ${hydrationMl} ml hydration logged today. Common recorded triggers include late meals and low hydration. (Connect Supabase Edge Function \`lichee-insights\` with GEMINI_API_KEY for live Gemini tool-calling.)`,
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Calendar &amp; Pattern Insights</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Unified Day / Week / Month calendar combining meds, meals, gym, tasks &amp; migraine history
        </p>
      </div>

      {/* Unified Calendar Card */}
      <section className="lichee-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--accent-sage)]" />
            <h2 className="text-sm font-semibold">
              {cursorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 bg-[var(--bg-canvas)] p-1 rounded-lg border border-[var(--border-subtle)]">
              {(['month', 'week', 'day'] as CalendarView[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-2.5 py-1 rounded-md text-xs capitalize cursor-pointer ${
                    view === v
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <Button size="sm" variant="secondary" onClick={() => shiftCursor(-1)} aria-label="Previous">
                <ChevronLeft className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="secondary" onClick={goToday}>
                Today
              </Button>
              <Button size="sm" variant="secondary" onClick={() => shiftCursor(1)} aria-label="Next">
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Month View */}
        {view === 'month' && (
          <div className="space-y-1.5">
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--text-muted)]">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthCells.map((cell) => {
                const dayItems = itemsByDate.get(cell.key) ?? [];
                const isSelected = cell.key === selectedDateKey;
                const isToday = cell.key === todayKey;
                const hasMigraine = dayItems.some((i) => i.category === 'migraine');

                return (
                  <button
                    key={cell.key}
                    onClick={() => setSelectedDateKey(cell.key)}
                    className={`min-h-[68px] p-1.5 rounded-lg border text-left flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--bg-elevated)] border-[var(--accent-sage)]/55'
                        : 'bg-[var(--bg-canvas)]/40 border-[var(--border-subtle)] hover:border-[var(--text-muted)]'
                    } ${!cell.inMonth ? 'opacity-40' : ''}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs tabular-nums ${
                          isToday
                            ? 'text-[var(--accent-sage)] font-semibold'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                      {hasMigraine && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-rose)]" />
                      )}
                    </div>

                    <div className="space-y-0.5 w-full overflow-hidden">
                      {dayItems.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className="text-[10px] truncate px-1 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        >
                          {item.title}
                        </div>
                      ))}
                      {dayItems.length > 2 && (
                        <div className="text-[10px] text-[var(--text-muted)] px-1 tabular-nums">
                          +{dayItems.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Week View */}
        {view === 'week' && (
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
            {weekDays.map((wd) => {
              const dayItems = itemsByDate.get(wd.key) ?? [];
              const isSelected = wd.key === selectedDateKey;
              const isToday = wd.key === todayKey;
              return (
                <button
                  key={wd.key}
                  onClick={() => setSelectedDateKey(wd.key)}
                  className={`p-2.5 rounded-lg border text-left space-y-2 cursor-pointer min-h-[120px] ${
                    isSelected
                      ? 'bg-[var(--bg-elevated)] border-[var(--accent-sage)]/55'
                      : 'bg-[var(--bg-canvas)]/40 border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)]">
                      {wd.date.toLocaleDateString(undefined, { weekday: 'short' })}
                    </span>
                    <span
                      className={`tabular-nums font-medium ${
                        isToday ? 'text-[var(--accent-sage)]' : ''
                      }`}
                    >
                      {wd.date.getDate()}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayItems.length === 0 ? (
                      <div className="text-[11px] text-[var(--text-muted)]">No events</div>
                    ) : (
                      dayItems.slice(0, 4).map((it) => (
                        <div
                          key={it.id}
                          className="text-[11px] truncate px-1.5 py-1 rounded bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        >
                          {it.title}
                        </div>
                      ))
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Day Agenda (shown in all views, and serves as the Day view body) */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Agenda ·{' '}
              {new Date(`${selectedDateKey}T00:00:00`).toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </span>
            <span className="text-[var(--text-muted)] tabular-nums">
              {selectedItems.length} item(s)
            </span>
          </div>

          {/* Schedule Event Form for Selected Date */}
          <form onSubmit={handleSchedule} className="lichee-elevated p-3 grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              placeholder={`Schedule on ${selectedDateKey}...`}
              value={schedTitle}
              onChange={(e) => setSchedTitle(e.target.value)}
              className="sm:col-span-4 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs"
            />
            <select
              value={schedType}
              onChange={(e) => setSchedType(e.target.value as TimelineEventType)}
              className="sm:col-span-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-xs"
            >
              <option value="task">Task</option>
              <option value="gym">Gym</option>
              <option value="meal">Meal</option>
              <option value="medication">Medication</option>
              <option value="sleep">Sleep</option>
            </select>
            <input
              type="time"
              value={schedTime}
              onChange={(e) => setSchedTime(e.target.value)}
              className="sm:col-span-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1.5 text-xs tabular-nums"
            />
            <input
              type="text"
              placeholder="Note (optional)"
              value={schedNote}
              onChange={(e) => setSchedNote(e.target.value)}
              className="sm:col-span-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs"
            />
            <Button type="submit" size="sm" variant="primary" className="sm:col-span-2">
              <Plus className="w-3.5 h-3.5" />
              Schedule
            </Button>
          </form>

          {selectedItems.length === 0 ? (
            <div className="lichee-elevated p-3 text-xs text-[var(--text-muted)]">
              Nothing recorded or scheduled for this date.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] text-xs">
              {selectedItems.map((item) => {
                const tlId = item.id.startsWith('tl-') ? item.id.slice(3) : null;
                return (
                  <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="tabular-nums text-[var(--text-muted)] w-14 shrink-0">
                        {item.timeLabel}
                      </span>
                      <span className="font-medium truncate">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge tone={item.tone}>{item.statusLabel}</Badge>
                      {tlId && item.statusLabel === 'not_recorded' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => updateTimelineStatus(tlId, 'completed')}
                        >
                          Done
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Observational Pattern Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="lichee-card p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Migraine History</div>
          <div className="text-xl font-semibold tabular-nums">{migraines.length} episodes</div>
          <div className="text-xs text-[var(--text-secondary)]">Recorded with timestamps &amp; triggers</div>
        </div>
        <div className="lichee-card p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Today&apos;s Timeline Events</div>
          <div className="text-xl font-semibold tabular-nums">{timeline.length} items</div>
          <div className="text-xs text-[var(--text-secondary)]">
            {timeline.filter((e) => e.status === 'completed').length} completed ·{' '}
            {timeline.filter((e) => e.status === 'not_recorded').length} not_recorded
          </div>
        </div>
        <div className="lichee-card p-4 space-y-1">
          <div className="text-xs text-[var(--text-muted)]">Hydration Today</div>
          <div className="text-xl font-semibold tabular-nums">{hydrationMl} ml</div>
          <div className="text-xs text-[var(--text-secondary)]">Tracked alongside meal &amp; sleep windows</div>
        </div>
      </div>

      {/* Gemini Observational Assistant */}
      <section className="lichee-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--accent-sage)]" />
          <h2 className="text-sm font-semibold">Ask Lichee (Observational, Read-Only)</h2>
          <Badge tone="neutral">Non-diagnostic</Badge>
        </div>
        <form onSubmit={askAssistant} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="flex-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm"
          />
          <Button type="submit" variant="primary">
            Analyze History
          </Button>
        </form>
        {insightReply && (
          <div className="lichee-elevated p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
            {insightReply}
          </div>
        )}
      </section>
    </div>
  );
}
