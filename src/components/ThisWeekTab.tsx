import { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChefHat,
  Clock,
  Flame,
  Lock,
  LockOpen,
  Minus,
  Plus,
  Shuffle,
  Star,
  Trash2,
} from 'lucide-react';
import type { PantryItem, Recipe, WeeklySlot } from '../types';
import { formatMealUtilityLine, getProteinSwapOptions, isComfortRecipe } from '../lib/shopping';

const SwapDinnerModal = lazy(() =>
  import('./SwapDinnerModal').then((m) => ({ default: m.SwapDinnerModal }))
);

export type WeekOffset = 0 | 1 | 2;

interface ThisWeekTabProps {
  weekOffset: WeekOffset;
  onChangeWeekOffset: (offset: WeekOffset) => void;
  weeklyPlan: WeeklySlot[];
  recipes: Recipe[];
  pantry: PantryItem[];
  favorites: Record<string, boolean>;
  hiddenRecipes: Record<string, boolean>;
  onToggleFavorite: (recipeId: string) => void;
  onToggleLockSlot: (slotIndex: number) => void;
  onToggleLockAll: () => void;
  onSwapSlot: (slotIndex: number, recipeId: string) => void;
  onAddDinnerToWeek: (recipeId: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onChangeServings: (slotIndex: number, servings: number) => void;
  onSuggestFreshWeek: () => void;
  onPromoteWeekToCurrent?: () => void;
  onOpenCook: (slotIndex: number) => void;
}

function getWeekDateLabel(offset: WeekOffset): string {
  const d = new Date();
  const day = d.getDay();
  // On Sat/Sun, roll forward to the upcoming Monday (e.g., Sun Nov 29 -> Mon Nov 30);
  // on Mon–Fri, stay on the current week's Monday.
  const mondayDiff = day === 0 ? 1 : day === 6 ? 2 : 1 - day;
  d.setDate(d.getDate() + mondayDiff + offset * 7);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function ThisWeekTab({
  weekOffset,
  onChangeWeekOffset,
  weeklyPlan,
  recipes,
  pantry,
  favorites,
  hiddenRecipes,
  onToggleFavorite,
  onToggleLockSlot,
  onToggleLockAll,
  onSwapSlot,
  onAddDinnerToWeek,
  onRemoveSlot,
  onChangeServings,
  onSuggestFreshWeek,
  onPromoteWeekToCurrent,
  onOpenCook,
}: ThisWeekTabProps) {
  const [pickerMode, setPickerMode] = useState<number | 'add' | null>(null);

  const visibleRecipes = useMemo(
    () => recipes.filter((r) => !hiddenRecipes[r.id]),
    [recipes, hiddenRecipes]
  );
  const recipeMap = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);

  const totalActive = weeklyPlan.reduce((sum, s) => sum + (recipeMap.get(s.recipeId)?.activeMin || 0), 0);
  const totalServings = weeklyPlan.reduce((sum, s) => sum + (s.servings || 4), 0);

  const openPicker = (mode: number | 'add') => {
    setPickerMode(mode);
  };

  const weekTitle =
    weekOffset === 0 ? 'This Week' : weekOffset === 1 ? 'Next Week' : 'In 2 Weeks';
  const allLocked = weeklyPlan.length > 0 && weeklyPlan.every((s) => s.locked);
  const unlockedCount = weeklyPlan.filter((s) => !s.locked).length;

  return (
    <div>
      {/* 3-Week Selector (This Week / Next Week / In 2 Weeks) */}
      <div className="segmented three" style={{ marginBottom: 14 }}>
        {([0, 1, 2] as WeekOffset[]).map((offset) => (
          <button
            key={offset}
            type="button"
            className={weekOffset === offset ? 'active' : ''}
            onClick={() => onChangeWeekOffset(offset)}
          >
            <div>{offset === 0 ? 'This Week' : offset === 1 ? 'Next Week' : 'In 2 Weeks'}</div>
            <div style={{ fontSize: '0.66rem', fontWeight: 500, opacity: 0.78 }}>
              Wk of {getWeekDateLabel(offset)}
            </div>
          </button>
        ))}
      </div>

      <div className="section-header">
        <div>
          <h1 className="section-title">{weekTitle}</h1>
        </div>
        {weeklyPlan.length === 0 ? (
          <button className="btn btn-primary btn-sm" onClick={onSuggestFreshWeek}>
            <Shuffle size={14} /> Suggest Week
          </button>
        ) : (
          <button
            type="button"
            className={`btn btn-sm ${allLocked ? 'btn-primary' : 'btn-secondary'}`}
            onClick={onToggleLockAll}
            title={allLocked ? 'Unlock week to edit or shuffle' : 'Lock week so ordered meals cannot be scrambled'}
          >
            {allLocked ? <Lock size={14} /> : <LockOpen size={14} />}
            {allLocked ? 'Week Locked' : 'Lock Week'}
          </button>
        )}
      </div>

      {weekOffset > 0 && weeklyPlan.length > 0 && onPromoteWeekToCurrent && (
        <button
          type="button"
          className="btn btn-secondary btn-sm btn-full"
          style={{ marginBottom: 12 }}
          onClick={onPromoteWeekToCurrent}
        >
          Make This My Active Week (Sync to Sheet &amp; Shop)
        </button>
      )}

      {/* Summary stats */}
      <div className="summary-strip">
        <div className="stat-box">
          <div className="stat-value">{weeklyPlan.length}</div>
          <div className="stat-label">Dinners Planned</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{totalActive}m</div>
          <div className="stat-label">Total Active</div>
        </div>
        <div className="stat-box">
          <div className="stat-value">{totalServings}</div>
          <div className="stat-label">Total Servings</div>
        </div>
      </div>

      {/* Empty state */}
      {weeklyPlan.length === 0 && (
        <div className="card" style={{ padding: 24, textAlign: 'center', marginBottom: 16 }}>
          <div className="serif" style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 6 }}>
            No dinners planned for {weekTitle.toLowerCase()} yet
          </div>
          <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Add a dinner below or tap <strong>Suggest</strong> to fill the week with varied cuisines.
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openPicker('add')}>
              <Plus size={15} /> Add a Dinner
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onSuggestFreshWeek}>
              <Shuffle size={14} /> Suggest Week
            </button>
          </div>
        </div>
      )}

      {/* Meal Cards */}
      {weeklyPlan.map((slot, idx) => {
        const recipe = recipeMap.get(slot.recipeId);
        if (!recipe) return null;
        const starred = Boolean(favorites[recipe.id]);
        const canSwapProtein = Boolean(getProteinSwapOptions(recipe));

        return (
          <article key={`${slot.slot}-${recipe.id}-${idx}`} className="meal-card">
            <div className="meal-hero" onClick={() => onOpenCook(idx)}>
              <img
                src={recipe.imageUrl}
                alt={recipe.title}
                width={600}
                height={375}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={idx === 0 ? 'high' : 'auto'}
              />
              <div className="meal-hero-overlay" />
              <span className="meal-slot-badge">{slot.slot}</span>

              <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6, alignItems: 'center' }}>
                {slot.status === 'Cooked' && (
                  <span className="meal-status-badge" style={{ position: 'static' }}>
                    <Check size={12} /> Cooked
                  </span>
                )}
                <button
                  type="button"
                  className="star-btn"
                  style={
                    slot.locked
                      ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' }
                      : undefined
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleLockSlot(idx);
                  }}
                  aria-label={slot.locked ? 'Unlock dinner' : 'Lock dinner'}
                  title={slot.locked ? 'Locked (protected from Suggest/Remove)' : 'Lock this dinner'}
                >
                  {slot.locked ? <Lock size={14} /> : <LockOpen size={14} />}
                </button>
                <button
                  type="button"
                  className={`star-btn ${starred ? 'starred' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(recipe.id);
                  }}
                  aria-label={starred ? 'Remove from favorites' : 'Favorite this meal'}
                  title={starred ? 'Favorited' : 'Save to Favorites'}
                >
                  <Star size={16} fill={starred ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="meal-hero-tags">
                <span className="glass-chip active-time">
                  <Flame size={12} /> {recipe.activeMin}m active
                </span>
                <span className="glass-chip">
                  <Clock size={12} /> {recipe.totalMin}m total
                </span>
                <span className="glass-chip">{recipe.cuisine}</span>
              </div>
            </div>

            <div className="meal-body">
              <h2 className="meal-title" onClick={() => onOpenCook(idx)}>
                {recipe.title}
              </h2>
              <div className="meal-meta">
                <span>{formatMealUtilityLine(recipe)}</span>
                {isComfortRecipe(recipe) && <span className="badge badge-coral">Comfort Food</span>}
                {slot.proteinOverride && (
                  <span className="badge badge-green">Protein: {slot.proteinOverride}</span>
                )}
                {!slot.proteinOverride && canSwapProtein && /pork/i.test(recipe.title) && (
                  <span className="badge badge-amber" onClick={() => onOpenCook(idx)} style={{ cursor: 'pointer' }}>
                    Swappable Protein
                  </span>
                )}
              </div>

              <div className="meal-actions">
                <div className="stepper" aria-label="Servings scaler">
                  <button
                    type="button"
                    onClick={() => onChangeServings(idx, Math.max(1, slot.servings - 1))}
                    aria-label="Decrease servings"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{slot.servings} serv</span>
                  <button
                    type="button"
                    onClick={() => onChangeServings(idx, Math.min(12, slot.servings + 1))}
                    aria-label="Increase servings"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  {!slot.locked && (
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 34, height: 34, color: 'var(--text-muted)' }}
                      onClick={() => onRemoveSlot(idx)}
                      aria-label={`Remove ${recipe.title} from this week`}
                      title="Remove from week"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                  {!slot.locked && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openPicker(idx)}
                    >
                      <ArrowLeftRight size={14} /> Swap
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenCook(idx)}
                  >
                    <ChefHat size={14} /> Cook
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}

      {/* Bottom actions: Add Dinner + Safe Suggest (only for unlocked slots, tucked away from accidental taps) */}
      {weeklyPlan.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
          {weeklyPlan.length < 7 && (
            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => openPicker('add')}
            >
              <Plus size={16} /> Add Another Dinner to {weekTitle}
            </button>
          )}
          {unlockedCount > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-full"
              style={{ color: 'var(--text-secondary)' }}
              onClick={() => {
                const msg =
                  unlockedCount === weeklyPlan.length
                    ? `Replace all ${unlockedCount} unlocked dinners in ${weekTitle} with fresh suggestions?`
                    : `Replace the ${unlockedCount} unlocked dinner${unlockedCount > 1 ? 's' : ''} in ${weekTitle}? (Locked meals will stay untouched.)`;
                if (window.confirm(msg)) {
                  onSuggestFreshWeek();
                }
              }}
            >
              <Shuffle size={14} />
              {unlockedCount === weeklyPlan.length
                ? `Suggest Fresh Meals for ${weekTitle}`
                : `Suggest for ${unlockedCount} Unlocked Slot${unlockedCount > 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      )}

      {/* Lazy-loaded Swap / Add Dinner Bottom Sheet */}
      {pickerMode !== null && (
        <Suspense fallback={null}>
          <SwapDinnerModal
            pickerMode={pickerMode}
            weekTitle={weekTitle}
            weeklyPlan={weeklyPlan}
            visibleRecipes={visibleRecipes}
            pantry={pantry}
            favorites={favorites}
            onToggleFavorite={onToggleFavorite}
            onSwapSlot={onSwapSlot}
            onAddDinnerToWeek={onAddDinnerToWeek}
            onClose={() => setPickerMode(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
