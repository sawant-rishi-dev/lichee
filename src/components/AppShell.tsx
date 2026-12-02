import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Sun,
  Moon,
  Plus,
  LayoutDashboard,
  HeartPulse,
  Utensils,
  Dumbbell,
  GraduationCap,
  CheckSquare,
  CalendarDays,
  Wallet,
  StickyNote,
  EyeOff,
  Zap,
  Sparkles,
} from 'lucide-react';
import { useThemeStimulus } from '@/context/ThemeStimulusContext';
import { useLicheeData } from '@/context/LicheeDataContext';
import { MigraineHitlBanner } from '@/components/MigraineHitlBanner';
import { Button } from '@/components/ui/Button';
import type { StimulusMode } from '@/types/lichee';

const NAV_ITEMS = [
  { to: '/', label: 'My Day', icon: LayoutDashboard },
  { to: '/health', label: 'Health', icon: HeartPulse },
  { to: '/nutrition', label: 'Nutrition', icon: Utensils },
  { to: '/fitness', label: 'Fitness', icon: Dumbbell },
  { to: '/academics', label: 'Academics', icon: GraduationCap },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  { to: '/money', label: 'Money', icon: Wallet },
  { to: '/calendar', label: 'Calendar & Insights', icon: CalendarDays },
];

export function AppShell({
  children,
  onOpenQuickLog,
  onOpenNotes,
}: {
  children: React.ReactNode;
  onOpenQuickLog: () => void;
  onOpenNotes: () => void;
}) {
  const { theme, toggleTheme, stimulusMode, setStimulusMode } = useThemeStimulus();
  const { activeMigraine, syncStatus } = useLicheeData();

  const stimulusOptions: { id: StimulusMode; label: string; icon: typeof Sparkles }[] = [
    { id: 'normal', label: 'Normal', icon: Sparkles },
    { id: 'low_stimulus', label: 'Low-Stim', icon: EyeOff },
    { id: 'quick_action', label: 'Quick', icon: Zap },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-5">
        <div className="px-3 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[var(--accent-sage-dim)] border border-[var(--accent-sage)]/40 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-[var(--accent-sage)]" />
            </div>
            <span className="font-semibold tracking-tight text-base">Lichee</span>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-snug">
            Less life management, more life awareness.
          </p>
        </div>

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2 rounded-lg text-sm border ${
                    isActive
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] font-medium'
                      : 'text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.to === '/health' && activeMigraine && (
                  <span className="w-2 h-2 rounded-full bg-[var(--accent-amber)]" title="Active migraine episode" />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="text-[11px] text-[var(--text-muted)] px-1">Stimulus State</div>
          <div className="grid grid-cols-3 gap-1 bg-[var(--bg-canvas)] p-1 rounded-lg border border-[var(--border-subtle)]">
            {stimulusOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setStimulusMode(opt.id)}
                className={`py-1 px-1.5 rounded-md text-[11px] font-medium cursor-pointer ${
                  stimulusMode === opt.id
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button variant="secondary" size="sm" className="w-full justify-between" onClick={toggleTheme}>
            <span>Theme: {theme === 'dark' ? 'OLED Dark' : 'Calm Light'}</span>
            {theme === 'dark' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-60 flex flex-col min-h-screen pb-20 md:pb-8">
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 md:hidden">
            <div className="w-5 h-5 rounded-md bg-[var(--accent-sage-dim)] border border-[var(--accent-sage)]/40 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-sage)]" />
            </div>
            <span className="font-semibold text-sm">Lichee</span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>
              {new Date().toLocaleDateString(undefined, {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
              })}
            </span>
            <span
              className={`px-2 py-0.5 rounded border text-[11px] ${
                syncStatus === 'synced'
                  ? 'border-[var(--accent-sage)]/30 text-[var(--accent-sage)] bg-[var(--accent-sage-dim)]'
                  : syncStatus === 'syncing'
                    ? 'border-[var(--accent-amber)]/30 text-[var(--accent-amber)] bg-[var(--accent-amber-dim)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
              title="Neon Postgres sync status"
            >
              {syncStatus === 'synced' ? 'Neon Synced' : syncStatus === 'syncing' ? 'Syncing...' : 'Local'}
            </span>
            {stimulusMode === 'low_stimulus' && (
              <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                Low-Stimulus Active · Zero Motion
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex md:hidden items-center gap-1">
              <button
                onClick={() =>
                  setStimulusMode(stimulusMode === 'low_stimulus' ? 'normal' : 'low_stimulus')
                }
                className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                title="Toggle Low-Stimulus Mode"
              >
                <EyeOff className="w-4 h-4" />
              </button>
              <button
                onClick={() => setStimulusMode('quick_action')}
                className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                title="Quick-Action Mode"
              >
                <Zap className="w-4 h-4" />
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] cursor-pointer"
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>
            </div>

            <Button variant="secondary" size="sm" onClick={onOpenNotes}>
              <StickyNote className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
              <span>Note</span>
            </Button>

            <Button variant="primary" size="sm" onClick={onOpenQuickLog}>
              <Plus className="w-3.5 h-3.5" />
              <span>Quick Log</span>
              <kbd className="hidden sm:inline-block text-[10px] opacity-75 ml-1 font-mono">⌘K</kbd>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 max-w-5xl w-full mx-auto">
          <MigraineHitlBanner />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] ${
                  isActive ? 'text-[var(--accent-sage)] font-medium' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[52px]">
                {item.label === 'Calendar & Insights' ? 'Calendar' : item.label}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
