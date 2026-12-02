import { useState } from 'react';
import { Droplets, Utensils } from 'lucide-react';
import { useLicheeData } from '@/context/LicheeDataContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { MealSlot } from '@/types/lichee';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

export function NutritionPage() {
  const { meals, foods, preferences, hydrationMl, logMeal, logWater } = useLicheeData();
  const [selectedSlot, setSelectedSlot] = useState<MealSlot>('dinner');

  const today = new Date().toISOString().slice(0, 10);
  const todayLogged = meals.filter((m) => m.meal_date === today && !m.is_planned_only);

  const totals = todayLogged.reduce(
    (acc, m) => ({
      protein: acc.protein + m.protein_g,
      calories: acc.calories + m.calories,
      carbs: acc.carbs + m.carbs_g,
      fats: acc.fats + m.fats_g,
    }),
    { protein: 0, calories: 0, carbs: 0, fats: 0 },
  );

  const remainingProtein = Math.max(0, Math.round((preferences.protein_target_g - totals.protein) * 10) / 10);
  const proteinPct = Math.min(100, Math.round((totals.protein / preferences.protein_target_g) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Nutrition · Protein &amp; Meal Awareness</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Protein-first tracking with fixed targets and Indian food presets
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => logWater(250)}>
          <Droplets className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
          Water +250 ml ({hydrationMl} ml)
        </Button>
      </div>

      {/* Protein-First Summary */}
      <section className="lichee-card p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Protein Consumed (Fixed Target)</div>
            <div className="text-2xl font-semibold tabular-nums mt-0.5">
              {Math.round(totals.protein * 10) / 10}g{' '}
              <span className="text-sm font-normal text-[var(--text-muted)]">
                / {preferences.protein_target_g}g
              </span>
            </div>
          </div>
          <Badge tone={remainingProtein === 0 ? 'sage' : 'neutral'}>
            {remainingProtein === 0 ? 'Target met' : `${remainingProtein}g remaining`}
          </Badge>
        </div>
        <div className="h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
          <div className="h-full bg-[var(--accent-sage)]" style={{ width: `${proteinPct}%` }} />
        </div>
        <div className="grid grid-cols-3 gap-3 pt-1 text-xs">
          <div className="lichee-elevated p-2.5">
            <div className="text-[var(--text-muted)]">Calories</div>
            <div className="text-sm font-semibold tabular-nums mt-0.5">
              {totals.calories} / {preferences.calories_target} kcal
            </div>
          </div>
          <div className="lichee-elevated p-2.5">
            <div className="text-[var(--text-muted)]">Carbs</div>
            <div className="text-sm font-semibold tabular-nums mt-0.5">{Math.round(totals.carbs)}g</div>
          </div>
          <div className="lichee-elevated p-2.5">
            <div className="text-[var(--text-muted)]">Fats</div>
            <div className="text-sm font-semibold tabular-nums mt-0.5">{Math.round(totals.fats)}g</div>
          </div>
        </div>
      </section>

      {/* Planned vs Actual Meals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="lichee-card p-4 space-y-3">
          <h2 className="text-sm font-semibold">Today&apos;s Meal Slots</h2>
          <div className="space-y-2">
            {SLOTS.map((slot) => {
              const slotMeals = meals.filter((m) => m.meal_date === today && m.meal_slot === slot);
              return (
                <div key={slot} className="lichee-elevated p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                      {slot}
                    </span>
                    <button
                      onClick={() => setSelectedSlot(slot)}
                      className="text-xs text-[var(--accent-sage)] hover:underline cursor-pointer"
                    >
                      + Log to {slot}
                    </button>
                  </div>
                  {slotMeals.length === 0 ? (
                    <div className="text-xs text-[var(--text-muted)]">not_recorded</div>
                  ) : (
                    slotMeals.map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-xs">
                        <span>{m.actual_name ?? `Planned: ${m.planned_name}`}</span>
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          {m.protein_g}g P · {m.calories} kcal
                        </span>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="lichee-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[var(--accent-sage)]" />
              Indian Food Presets → <span className="capitalize text-[var(--accent-sage)]">{selectedSlot}</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {foods.map((food) => (
              <button
                key={food.id}
                onClick={() => logMeal({ slot: selectedSlot, food, servings: 1 })}
                className="lichee-elevated p-3 text-left hover:border-[var(--accent-sage)]/40 cursor-pointer"
              >
                <div className="text-xs font-medium">{food.name}</div>
                <div className="text-[11px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                  {food.protein_g}g P · {food.carbs_g}g C · {food.fats_g}g F · {food.calories} kcal
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
