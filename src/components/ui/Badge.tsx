import React from 'react';
import { clsx } from 'clsx';

type BadgeTone = 'neutral' | 'sage' | 'amber' | 'rose';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
  sage: 'bg-[var(--accent-sage-dim)] text-[var(--accent-sage)] border-[var(--accent-sage)]/25',
  amber: 'bg-[var(--accent-amber-dim)] text-[var(--accent-amber)] border-[var(--accent-amber)]/25',
  rose: 'bg-[var(--accent-rose-dim)] text-[var(--accent-rose)] border-[var(--accent-rose)]/25',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
