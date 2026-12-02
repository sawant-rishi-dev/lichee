import { useMemo, useState } from 'react';
import { Wallet, ArrowRightLeft, TrendingUp, TrendingDown } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

function toDateKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function toMonthKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

type GraphRange = '7d' | '1m' | '1y';

export function MoneyPage() {
  const {
    haveBalance,
    debtBalance,
    moneyTransactions,
    addHaveMoney,
    spendMoney,
    addDebt,
    clearDebtWithHave,
  } = useLicheeData();

  const [showHaveCustom, setShowHaveCustom] = useState(false);
  const [haveCustomAmt, setHaveCustomAmt] = useState('');
  const [haveCustomNote, setHaveCustomNote] = useState('');

  const [showDebtCustom, setShowDebtCustom] = useState(false);
  const [debtCustomAmt, setDebtCustomAmt] = useState('');
  const [debtCustomNote, setDebtCustomNote] = useState('');
  const [debtAction, setDebtAction] = useState<'spend' | 'debt_add'>('spend');

  const [clearAmt, setClearAmt] = useState('');
  const [graphRange, setGraphRange] = useState<GraphRange>('7d');

  // Build cumulative Ogive data for 7d, 1m (30d), or 1y (12m)
  const ogivePoints = useMemo(() => {
    const buckets: { key: string; label: string; earn: number; spend: number }[] = [];

    if (graphRange === '7d' || graphRange === '1m') {
      const count = graphRange === '7d' ? 7 : 30;
      for (let i = count - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = toDateKey(d.toISOString());
        const label =
          graphRange === '7d'
            ? d.toLocaleDateString(undefined, { weekday: 'short' })
            : `${d.getDate()}/${d.getMonth() + 1}`;
        const dayTx = moneyTransactions.filter((t) => toDateKey(t.created_at) === key);
        const earn = dayTx.filter((t) => t.kind === 'earn').reduce((s, t) => s + t.amount, 0);
        const spend = dayTx
          .filter((t) => t.kind === 'spend' || t.kind === 'debt_add')
          .reduce((s, t) => s + t.amount, 0);
        buckets.push({ key, label, earn, spend });
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        const key = toMonthKey(d.toISOString());
        const label = d.toLocaleDateString(undefined, { month: 'short' });
        const monthTx = moneyTransactions.filter((t) => toMonthKey(t.created_at) === key);
        const earn = monthTx.filter((t) => t.kind === 'earn').reduce((s, t) => s + t.amount, 0);
        const spend = monthTx
          .filter((t) => t.kind === 'spend' || t.kind === 'debt_add')
          .reduce((s, t) => s + t.amount, 0);
        buckets.push({ key, label, earn, spend });
      }
    }

    let cumEarn = 0;
    let cumSpend = 0;
    return buckets.map((b) => {
      cumEarn += b.earn;
      cumSpend += b.spend;
      return {
        ...b,
        cumEarn,
        cumSpend,
      };
    });
  }, [moneyTransactions, graphRange]);

  const rangeEarned = ogivePoints[ogivePoints.length - 1]?.cumEarn ?? 0;
  const rangeSpent = ogivePoints[ogivePoints.length - 1]?.cumSpend ?? 0;
  const maxOgiveValue = Math.max(100, rangeEarned, rangeSpent);
  const maxClearable = Math.min(haveBalance, debtBalance);

  const handleHaveCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(haveCustomAmt);
    if (!val || val <= 0) return;
    addHaveMoney(val, haveCustomNote);
    setHaveCustomAmt('');
    setHaveCustomNote('');
    setShowHaveCustom(false);
  };

  const handleDebtCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(debtCustomAmt);
    if (!val || val <= 0) return;
    if (debtAction === 'spend') {
      spendMoney(val, debtCustomNote, true);
    } else {
      addDebt(val, debtCustomNote);
    }
    setDebtCustomAmt('');
    setDebtCustomNote('');
    setShowDebtCustom(false);
  };

  const handleClearDebt = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(clearAmt);
    if (!val || val <= 0) return;
    clearDebtWithHave(val);
    setClearAmt('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
          <Wallet className="w-5 h-5 text-[var(--accent-sage)]" />
          Money · Have &amp; Debt
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Simple tracking for what you have, what you spend, and clearing debt
        </p>
      </div>

      {/* Two Main Cards: HAVE (Green) and DEBT (Red) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* HAVE CARD (GREEN) */}
        <section className="lichee-card p-5 space-y-4 border-[var(--accent-sage)]/35">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-sage)]">
              Have
            </span>
            <Badge tone="sage">Available</Badge>
          </div>

          <div className="text-3xl font-semibold tabular-nums text-[var(--accent-sage)]">
            ₹{haveBalance.toLocaleString()}
          </div>

          {/* Two simple green buttons: +100 and Custom */}
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              size="lg"
              variant="primary"
              onClick={() => addHaveMoney(100, 'Quick +100')}
            >
              +100
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="border-[var(--accent-sage)]/40 text-[var(--accent-sage)]"
              onClick={() => setShowHaveCustom((v) => !v)}
            >
              Custom
            </Button>
          </div>

          {showHaveCustom && (
            <form onSubmit={handleHaveCustomSubmit} className="lichee-elevated p-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="Amount (₹)"
                  value={haveCustomAmt}
                  onChange={(e) => setHaveCustomAmt(e.target.value)}
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs tabular-nums"
                  autoFocus
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={haveCustomNote}
                  onChange={(e) => setHaveCustomNote(e.target.value)}
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
              <Button type="submit" size="sm" variant="primary" className="w-full">
                Add to Have
              </Button>
            </form>
          )}
        </section>

        {/* DEBT CARD (RED) */}
        <section className="lichee-card p-5 space-y-4 border-[var(--accent-rose)]/35">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-rose)]">
              Debt / Spend
            </span>
            <Badge tone="rose">Owed</Badge>
          </div>

          <div className="text-3xl font-semibold tabular-nums text-[var(--accent-rose)]">
            ₹{debtBalance.toLocaleString()}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              size="lg"
              variant="rose"
              onClick={() => addDebt(100, 'Quick +100 debt')}
            >
              +100 Debt
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="border-[var(--accent-rose)]/40 text-[var(--accent-rose)]"
              onClick={() => setShowDebtCustom((v) => !v)}
            >
              Custom
            </Button>
          </div>

          {showDebtCustom && (
            <form onSubmit={handleDebtCustomSubmit} className="lichee-elevated p-3 space-y-2">
              <div className="flex gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setDebtAction('spend')}
                  className={`flex-1 py-1 rounded-md border cursor-pointer ${debtAction === 'spend'
                    ? 'bg-[var(--accent-rose-dim)] text-[var(--accent-rose)] border-[var(--accent-rose)]/40'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                >
                  Log Spend
                </button>
                <button
                  type="button"
                  onClick={() => setDebtAction('debt_add')}
                  className={`flex-1 py-1 rounded-md border cursor-pointer ${debtAction === 'debt_add'
                    ? 'bg-[var(--accent-rose-dim)] text-[var(--accent-rose)] border-[var(--accent-rose)]/40'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                >
                  Add Debt
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="1"
                  step="any"
                  placeholder="Amount (₹)"
                  value={debtCustomAmt}
                  onChange={(e) => setDebtCustomAmt(e.target.value)}
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs tabular-nums"
                  autoFocus
                />
                <input
                  type="text"
                  placeholder="What for?"
                  value={debtCustomNote}
                  onChange={(e) => setDebtCustomNote(e.target.value)}
                  className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 py-1.5 text-xs"
                />
              </div>
              <Button type="submit" size="sm" variant="rose" className="w-full">
                {debtAction === 'spend' ? 'Record Spend' : 'Add to Debt'}
              </Button>
            </form>
          )}
        </section>
      </div>

      {/* Clear Debt Using Have Money */}
      <section className="lichee-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-[var(--accent-sage)]" />
            <h2 className="text-sm font-semibold">Use Have Money to Clear Debt</h2>
          </div>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            Max clearable now: ₹{maxClearable.toLocaleString()}
          </span>
        </div>

        <form onSubmit={handleClearDebt} className="flex flex-wrap items-center gap-2">
          <input
            type="number"
            min="1"
            max={maxClearable || undefined}
            step="any"
            placeholder="Amount to clear (₹)"
            value={clearAmt}
            onChange={(e) => setClearAmt(e.target.value)}
            className="flex-1 min-w-[160px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-sm tabular-nums"
          />
          <Button type="submit" variant="primary" disabled={maxClearable <= 0}>
            Clear Debt
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={maxClearable <= 0}
            onClick={() => clearDebtWithHave(maxClearable, 'Cleared max debt')}
          >
            Clear Max (₹{maxClearable.toLocaleString()})
          </Button>
        </form>
      </section>

      {/* Ogive Graph: Cumulative Earned (Green) vs Spent (Red) */}
      <section className="lichee-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Earn vs. Spend Ogive (Cumulative)</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Green curve: cumulative earned · Red curve: cumulative spent / debt
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[var(--bg-canvas)] p-1 rounded-lg border border-[var(--border-subtle)]">
            {([
              { id: '7d', label: '7 Days' },
              { id: '1m', label: '1 Month' },
              { id: '1y', label: '1 Year' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setGraphRange(opt.id)}
                className={`px-2.5 py-1 rounded-md text-xs cursor-pointer ${graphRange === opt.id
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums">
          <span className="flex items-center gap-1.5 text-[var(--accent-sage)]">
            <TrendingUp className="w-3.5 h-3.5" />
            Earned: ₹{rangeEarned.toLocaleString()}
          </span>
          <span className="flex items-center gap-1.5 text-[var(--accent-rose)]">
            <TrendingDown className="w-3.5 h-3.5" />
            Spent: ₹{rangeSpent.toLocaleString()}
          </span>
        </div>

        {/* SVG Ogive Graph */}
        {(() => {
          const W = 580;
          const H = 185;
          const padL = 46;
          const padR = 16;
          const padT = 16;
          const padB = 28;
          const plotW = W - padL - padR;
          const plotH = H - padT - padB;
          const n = ogivePoints.length;

          const xAt = (idx: number) => (n <= 1 ? padL : padL + (idx / (n - 1)) * plotW);
          const yAt = (val: number) => padT + plotH - (val / maxOgiveValue) * plotH;

          const earnCoords = ogivePoints.map((p, i) => `${xAt(i)},${yAt(p.cumEarn)}`).join(' ');
          const spendCoords = ogivePoints.map((p, i) => `${xAt(i)},${yAt(p.cumSpend)}`).join(' ');

          const earnArea = `${padL},${padT + plotH} ${earnCoords} ${xAt(n - 1)},${padT + plotH}`;
          const spendArea = `${padL},${padT + plotH} ${spendCoords} ${xAt(n - 1)},${padT + plotH}`;

          const labelStep = graphRange === '1m' ? 5 : 1;

          return (
            <div className="w-full overflow-x-auto">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48" role="img" aria-label="Earn vs Spend Ogive Graph">
                {/* Horizontal gridlines */}
                {[0, 0.5, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const val = Math.round(maxOgiveValue * frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={W - padR}
                        y2={y}
                        stroke="var(--border-subtle)"
                        strokeWidth="1"
                        strokeDasharray={frac === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fontSize="10"
                        fill="var(--text-muted)"
                      >
                        ₹{val}
                      </text>
                    </g>
                  );
                })}

                {/* Soft areas under ogive curves */}
                <polygon points={earnArea} fill="var(--accent-sage)" fillOpacity="0.10" />
                <polygon points={spendArea} fill="var(--accent-rose)" fillOpacity="0.10" />

                {/* Ogive lines */}
                <polyline
                  fill="none"
                  stroke="var(--accent-sage)"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={earnCoords}
                />
                <polyline
                  fill="none"
                  stroke="var(--accent-rose)"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={spendCoords}
                />

                {/* Data points & X-axis labels */}
                {ogivePoints.map((p, idx) => (
                  <g key={p.key}>
                    <circle cx={xAt(idx)} cy={yAt(p.cumEarn)} r="3" fill="var(--accent-sage)" />
                    <circle cx={xAt(idx)} cy={yAt(p.cumSpend)} r="3" fill="var(--accent-rose)" />
                    {(idx % labelStep === 0 || idx === n - 1) && (
                      <text
                        x={xAt(idx)}
                        y={H - 8}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--text-muted)"
                      >
                        {p.label}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>
          );
        })()}
      </section>

      {/* Recent Activity */}
      <section className="lichee-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent Activity</h2>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {moneyTransactions.length} entries
          </span>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] text-xs">
          {moneyTransactions.slice(0, 12).map((tx) => {
            const isGreen = tx.kind === 'earn' || tx.kind === 'debt_clear';
            return (
              <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium text-sm">{tx.note || tx.kind}</div>
                  <div className="text-[var(--text-muted)] tabular-nums">
                    {new Date(tx.created_at).toLocaleString([], {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={isGreen ? 'sage' : 'rose'}>
                    {tx.kind.replace('_', ' ')}
                  </Badge>
                  <span
                    className={`font-semibold tabular-nums text-sm ${isGreen ? 'text-[var(--accent-sage)]' : 'text-[var(--accent-rose)]'
                      }`}
                  >
                    {tx.kind === 'earn' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
