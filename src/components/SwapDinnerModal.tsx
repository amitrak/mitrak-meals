import { useMemo, useState } from 'react';
import { Baby, Heart, Leaf, ShoppingBag, Star, X } from 'lucide-react';
import type { PantryItem, Recipe, WeeklySlot } from '../types';
import {
  buildPantryIndex,
  getRecipePantryMatch,
  isComfortRecipe,
  isExtraHealthyRecipe,
  isKidFriendlyRecipe,
  isVegetarianRecipe,
} from '../lib/shopping';

interface SwapDinnerModalProps {
  pickerMode: number | 'add';
  weekTitle: string;
  weeklyPlan: WeeklySlot[];
  visibleRecipes: Recipe[];
  pantry: PantryItem[];
  favorites: Record<string, boolean>;
  onToggleFavorite: (recipeId: string) => void;
  onSwapSlot: (slotIndex: number, recipeId: string) => void;
  onAddDinnerToWeek: (recipeId: string) => void;
  onClose: () => void;
}

export function SwapDinnerModal({
  pickerMode,
  weekTitle,
  weeklyPlan,
  visibleRecipes,
  pantry,
  favorites,
  onToggleFavorite,
  onSwapSlot,
  onAddDinnerToWeek,
  onClose,
}: SwapDinnerModalProps) {
  const [swapCuisine, setSwapCuisine] = useState<string>('All');
  const [sortFewestToBuy, setSortFewestToBuy] = useState<boolean>(true);
  const [onlyExtraHealthy, setOnlyExtraHealthy] = useState<boolean>(false);
  const [onlyKidFriendly, setOnlyKidFriendly] = useState<boolean>(false);
  const [onlyVegetarian, setOnlyVegetarian] = useState<boolean>(false);
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);

  const pantryMatchMap = useMemo(() => {
    const idx = buildPantryIndex(pantry);
    const m = new Map<string, { haveCount: number; buyCount: number; totalCount: number }>();
    for (const r of visibleRecipes) {
      m.set(r.id, getRecipePantryMatch(r, idx));
    }
    return m;
  }, [visibleRecipes, pantry]);

  const cuisines = useMemo(
    () => [
      'All',
      ...Array.from(new Set(visibleRecipes.map((r) => r.cuisine))).sort((a, b) => a.localeCompare(b)),
    ],
    [visibleRecipes]
  );

  const swapCandidates = useMemo(() => {
    const list = visibleRecipes.filter((r) => {
      if (swapCuisine !== 'All' && r.cuisine !== swapCuisine) return false;
      if (onlyExtraHealthy && !isExtraHealthyRecipe(r)) return false;
      if (onlyKidFriendly && !isKidFriendlyRecipe(r)) return false;
      if (onlyVegetarian && !isVegetarianRecipe(r)) return false;
      if (onlyFavorites && !favorites[r.id]) return false;
      return true;
    });

    if (sortFewestToBuy) {
      return [...list].sort((a, b) => {
        const buyA = pantryMatchMap.get(a.id)?.buyCount ?? 99;
        const buyB = pantryMatchMap.get(b.id)?.buyCount ?? 99;
        if (buyA !== buyB) return buyA - buyB;
        const favA = favorites[a.id] ? 0 : 1;
        const favB = favorites[b.id] ? 0 : 1;
        return favA - favB;
      });
    }
    return list;
  }, [
    visibleRecipes,
    swapCuisine,
    onlyExtraHealthy,
    onlyKidFriendly,
    onlyVegetarian,
    onlyFavorites,
    favorites,
    sortFewestToBuy,
    pantryMatchMap,
  ]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              {pickerMode === 'add' ? `Add to ${weekTitle}` : `Swap ${weeklyPlan[pickerMode]?.slot}`}
            </div>
            <div className="serif" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              Choose a Dinner
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Smart Filter Toggles + Wrapped A-Z Cuisine Pills */}
        <div style={{ padding: '12px 16px 6px', borderBottom: '1px solid var(--border)' }}>
          <div className="pill-row" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`pill ${sortFewestToBuy ? 'active' : ''}`}
              onClick={() => setSortFewestToBuy((v) => !v)}
            >
              <ShoppingBag size={13} /> Fewest to Buy
            </button>
            <button
              type="button"
              className={`pill ${onlyKidFriendly ? 'active' : ''}`}
              onClick={() => setOnlyKidFriendly((v) => !v)}
            >
              <Baby size={13} /> Kid-Friendly
            </button>
            <button
              type="button"
              className={`pill ${onlyVegetarian ? 'active' : ''}`}
              onClick={() => setOnlyVegetarian((v) => !v)}
            >
              <Leaf size={13} /> Vegetarian
            </button>
            <button
              type="button"
              className={`pill ${onlyExtraHealthy ? 'active' : ''}`}
              onClick={() => setOnlyExtraHealthy((v) => !v)}
            >
              <Heart size={13} /> Extra Healthy
            </button>
            <button
              type="button"
              className={`pill ${onlyFavorites ? 'active' : ''}`}
              onClick={() => setOnlyFavorites((v) => !v)}
            >
              <Star size={13} /> Favorites
            </button>
          </div>

          <div className="pill-row">
            {cuisines.map((c) => (
              <button
                key={c}
                type="button"
                className={`pill ${swapCuisine === c ? 'active' : ''}`}
                onClick={() => setSwapCuisine(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {swapCandidates.length === 0 && (
            <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No meals match those filters. Try turning off a filter above.
            </div>
          )}

          {swapCandidates.map((r) => {
            const isCurrent = typeof pickerMode === 'number' && weeklyPlan[pickerMode]?.recipeId === r.id;
            const alreadyInWeek = weeklyPlan.some((s, i) => i !== pickerMode && s.recipeId === r.id);
            const starred = Boolean(favorites[r.id]);
            const comfort = isComfortRecipe(r);
            const extraHealthy = isExtraHealthyRecipe(r);
            const kidFriendly = isKidFriendlyRecipe(r);
            const vegetarian = isVegetarianRecipe(r);

            return (
              <div
                key={r.id}
                className="card"
                onClick={() => {
                  if (pickerMode === 'add') {
                    onAddDinnerToWeek(r.id);
                  } else {
                    onSwapSlot(pickerMode, r.id);
                  }
                  onClose();
                }}
                style={{
                  display: 'flex',
                  gap: 12,
                  padding: 10,
                  cursor: 'pointer',
                  borderColor: isCurrent ? 'var(--primary)' : 'var(--border)',
                  background: isCurrent ? 'var(--primary-soft)' : 'var(--surface)',
                }}
              >
                <img
                  src={r.imageUrl}
                  alt={r.title}
                  width={78}
                  height={68}
                  loading="lazy"
                  decoding="async"
                  style={{ width: 78, height: 68, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', lineHeight: 1.25 }}>{r.title}</div>
                    <button
                      type="button"
                      className={`star-btn ${starred ? 'starred' : ''}`}
                      style={{ width: 28, height: 28 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(r.id);
                      }}
                      aria-label="Favorite"
                    >
                      <Star size={13} fill={starred ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    {r.cuisine} · {r.activeMin}m active / {r.totalMin}m total
                  </div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 5 }}>
                    {comfort && <span className="badge badge-coral">Comfort Food</span>}
                    {kidFriendly && <span className="badge badge-amber">Kid-Friendly</span>}
                    {vegetarian && <span className="badge badge-green">Vegetarian</span>}
                    {extraHealthy && !vegetarian && <span className="badge badge-green">Extra Healthy</span>}
                    {alreadyInWeek && <span className="badge badge-coral">In Week</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
