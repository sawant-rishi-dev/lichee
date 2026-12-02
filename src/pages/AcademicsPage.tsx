import { GraduationCap } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Badge } from '@/components/ui/Badge';

function computeSafeSkips(attended: number, total: number, requiredPct: number): number {
  const req = requiredPct / 100;
  if (req <= 0) return 99;
  const maxTotal = Math.floor(attended / req);
  return Math.max(0, maxTotal - total);
}

export function AcademicsPage() {
  const { subjects } = useLicheeData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Academics · College &amp; Attendance</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Subject-wise attendance vs. 75% threshold with exact Safe Skips Remaining
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {subjects.map((sub) => {
          const pct = sub.total_classes > 0 ? Math.round((sub.attended_classes / sub.total_classes) * 1000) / 10 : 100;
          const safeSkips = computeSafeSkips(sub.attended_classes, sub.total_classes, sub.required_attendance_pct);
          const healthy = pct >= sub.required_attendance_pct;

          return (
            <div key={sub.id} className="lichee-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{sub.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {sub.code} · {sub.faculty} · {sub.room}
                  </div>
                </div>
                <GraduationCap className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-semibold tabular-nums">{pct}%</span>
                <Badge tone={healthy ? 'sage' : 'amber'}>
                  {safeSkips > 0 ? `${safeSkips} safe skips left` : 'At threshold'}
                </Badge>
              </div>

              <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                {sub.attended_classes} / {sub.total_classes} attended · Next: {sub.next_slot ?? 'TBA'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
