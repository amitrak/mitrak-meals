import { useMemo, useRef, useState } from 'react';
import {
  Baby,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Image as ImageIcon,
  Leaf,
  List,
  Plus,
  Search,
  ShoppingBag,
  Star,
} from 'lucide-react';
import type { CookHistoryEntry, PantryItem, Recipe, WeeklySlot } from '../types';
import {
  buildPantryIndex,
  formatMealUtilityLine,
  getRecipePantryMatch,
  isComfortRecipe,
  isExtraHealthyRecipe,
  isKidFriendlyRecipe,
  isVegetarianRecipe,
} from '../lib/shopping';

interface RecipesSettingsTabProps {
  recipes: Recipe[];
  pantry: PantryItem[];
  weeklyPlan: WeeklySlot[];
  favorites: Record<string, boolean>;
  hiddenRecipes: Record<string, boolean>;
  cookHistory: Record<string, CookHistoryEntry>;
  onOpenRecipe: (recipe: Recipe) => void;
  onToggleFavorite: (recipeId: string) => void;
  onToggleHidden: (recipeId: string) => void;
  onToggleInWeek: (recipeId: string) => void;
  onOpenAddRecipe: () => void;
}

export function RecipesSettingsTab({
  recipes,
  pantry,
  weeklyPlan,
  favorites,
  hiddenRecipes,
  cookHistory,
  onOpenRecipe,
  onToggleFavorite,
  onToggleHidden,
  onToggleInWeek,
  onOpenAddRecipe,
}: RecipesSettingsTabProps) {
  const [viewMode, setViewMode] = useState<'gallery' | 'list'>(() => {
    try {
      return (localStorage.getItem('hearth_recipe_view_v1') as 'gallery' | 'list') || 'gallery';
    } catch {
      return 'gallery';
    }
  });
  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState('All');
  const [sortFewestToBuy, setSortFewestToBuy] = useState(false);
  const [onlyKidFriendly, setOnlyKidFriendly] = useState(false);
  const [onlyVegetarian, setOnlyVegetarian] = useState(false);
  const [onlyExtraHealthy, setOnlyExtraHealthy] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showHiddenDrawer, setShowHiddenDrawer] = useState(false);

  // Touch swipe-left to hide support
  const touchStartX = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (recipeId: string, e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const deltaX = touchStartX.current - endX;
    touchStartX.current = null;
    if (deltaX > 95) {
      onToggleHidden(recipeId);
    }
  };

  const changeViewMode = (mode: 'gallery' | 'list') => {
    setViewMode(mode);
    try {
      localStorage.setItem('hearth_recipe_view_v1', mode);
    } catch { /* ignore */ }
  };

  const visibleRecipes = useMemo(() => recipes.filter((r) => !hiddenRecipes[r.id]), [recipes, hiddenRecipes]);
  const archivedRecipes = useMemo(() => recipes.filter((r) => hiddenRecipes[r.id]), [recipes, hiddenRecipes]);

  const inWeekIds = useMemo(() => new Set(weeklyPlan.map((s) => s.recipeId)), [weeklyPlan]);
  const pantryMatchMap = useMemo(() => {
    const idx = buildPantryIndex(pantry);
    const m = new Map<string, { haveCount: number; buyCount: number; totalCount: number }>();
    for (const r of visibleRecipes) {
      m.set(r.id, getRecipePantryMatch(r, idx));
    }
    return m;
  }, [visibleRecipes, pantry]);

  const cuisines = ['All', ...Array.from(new Set(visibleRecipes.map((r) => r.cuisine))).sort((a, b) => a.localeCompare(b))];
  const filtered = useMemo(() => {
    const list = visibleRecipes.filter((r) => {
      if (cuisine !== 'All' && r.cuisine !== cuisine) return false;
      if (onlyKidFriendly && !isKidFriendlyRecipe(r)) return false;
      if (onlyVegetarian && !isVegetarianRecipe(r)) return false;
      if (onlyExtraHealthy && !isExtraHealthyRecipe(r)) return false;
      if (onlyFavorites && !favorites[r.id]) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
        );
      }
      return true;
    });

    if (sortFewestToBuy) {
      return [...list].sort((a, b) => {
        const buyA = pantryMatchMap.get(a.id)?.buyCount ?? 99;
        const buyB = pantryMatchMap.get(b.id)?.buyCount ?? 99;
        return buyA - buyB;
      });
    }
    return list;
  }, [
    visibleRecipes,
    cuisine,
    onlyKidFriendly,
    onlyVegetarian,
    onlyExtraHealthy,
    onlyFavorites,
    favorites,
    query,
    sortFewestToBuy,
    pantryMatchMap,
  ]);

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 12 }}>
        <div>
          <h1 className="section-title">Recipes</h1>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
            {visibleRecipes.length} dinners · swipe left or tap hide to archive
          </div>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenAddRecipe}>
          <Plus size={15} /> Add / Save Link
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center' }}>
        <div className="input-with-icon" style={{ flex: 1 }}>
          <Search size={16} />
          <input
            className="input"
            placeholder="Search sweet potato, couscous, delicata..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div
          style={{
            display: 'inline-flex',
            background: 'var(--surface-muted)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 3,
            gap: 2,
            flexShrink: 0,
          }}
          aria-label="Recipe layout view"
        >
          <button
            type="button"
            onClick={() => changeViewMode('gallery')}
            title="Photo view"
            aria-label="Photo view"
            style={{
              border: 'none',
              borderRadius: 9,
              padding: '7px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: viewMode === 'gallery' ? 'var(--surface)' : 'transparent',
              color: viewMode === 'gallery' ? 'var(--primary)' : 'var(--text-muted)',
              boxShadow: viewMode === 'gallery' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            <ImageIcon size={14} /> Photos
          </button>
          <button
            type="button"
            onClick={() => changeViewMode('list')}
            title="Compact list view"
            aria-label="Compact list view"
            style={{
              border: 'none',
              borderRadius: 9,
              padding: '7px 10px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: viewMode === 'list' ? 'var(--surface)' : 'transparent',
              color: viewMode === 'list' ? 'var(--primary)' : 'var(--text-muted)',
              boxShadow: viewMode === 'list' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            <List size={14} /> List
          </button>
        </div>
      </div>

      {/* Smart Filter Toggles */}
      <div className="pill-row" style={{ marginBottom: 8 }}>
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
        <button
          type="button"
          className={`pill ${sortFewestToBuy ? 'active' : ''}`}
          onClick={() => setSortFewestToBuy((v) => !v)}
        >
          <ShoppingBag size={13} /> Fewest to Buy
        </button>
      </div>

      {/* Wrapped A-Z Cuisine Pills */}
      <div className="pill-row" style={{ marginBottom: 14 }}>
        {cuisines.map((c) => (
          <button
            key={c}
            type="button"
            className={`pill ${cuisine === c ? 'active' : ''}`}
            onClick={() => setCuisine(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.length === 0 && (
          <div className="card" style={{ padding: 20, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            No recipes match your current filters.
          </div>
        )}

        {filtered.map((recipe) => {
          const starred = Boolean(favorites[recipe.id]);
          const inWeek = inWeekIds.has(recipe.id);
          const comfort = isComfortRecipe(recipe);
          const extraHealthy = isExtraHealthyRecipe(recipe);
          const kidFriendly = isKidFriendlyRecipe(recipe);
          const vegetarian = isVegetarianRecipe(recipe);
          const hist = cookHistory[recipe.id];

          if (viewMode === 'gallery') {
            return (
              <article
                key={recipe.id}
                className="meal-card"
                style={{ marginBottom: 4 }}
                onTouchStart={handleTouchStart}
                onTouchEnd={(e) => handleTouchEnd(recipe.id, e)}
              >
                <div className="meal-hero" onClick={() => onOpenRecipe(recipe)}>
                  <img src={recipe.imageUrl} alt={recipe.title} loading="lazy" />
                  <div className="meal-hero-overlay" />

                  <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 5, flexWrap: 'wrap', maxWidth: '70%' }}>
                    <span className="meal-slot-badge" style={{ position: 'static' }}>
                      {recipe.cuisine}
                    </span>
                    {comfort && (
                      <span
                        className="meal-slot-badge"
                        style={{ position: 'static', background: 'rgba(180, 62, 42, 0.92)', color: '#fff' }}
                      >
                        Comfort Food
                      </span>
                    )}
                    {kidFriendly && (
                      <span
                        className="meal-slot-badge"
                        style={{ position: 'static', background: 'rgba(254, 243, 199, 0.95)', color: '#92400E' }}
                      >
                        Kid-Friendly
                      </span>
                    )}
                    {vegetarian && (
                      <span
                        className="meal-slot-badge"
                        style={{ position: 'static', background: 'rgba(27, 67, 50, 0.92)', color: '#fff' }}
                      >
                        Vegetarian
                      </span>
                    )}
                    {!vegetarian && extraHealthy && (
                      <span
                        className="meal-slot-badge"
                        style={{ position: 'static', background: 'rgba(27, 67, 50, 0.9)', color: '#fff' }}
                      >
                        Extra Healthy
                      </span>
                    )}
                  </div>

                  <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="star-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleHidden(recipe.id);
                      }}
                      aria-label={`Hide ${recipe.title}`}
                      title="Hide / Archive recipe"
                    >
                      <EyeOff size={15} />
                    </button>
                    <button
                      type="button"
                      className={`star-btn ${starred ? 'starred' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(recipe.id);
                      }}
                      aria-label={starred ? 'Remove from favorites' : 'Favorite recipe'}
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
                  </div>
                </div>

                <div
                  style={{
                    padding: '12px 14px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => onOpenRecipe(recipe)}>
                    <div className="serif" style={{ fontSize: '1.03rem', fontWeight: 600, lineHeight: 1.25, color: 'var(--text)' }}>
                      {recipe.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      {formatMealUtilityLine(recipe)}
                    </div>
                    {hist && (hist.timesCooked > 0 || hist.rating) && (
                      <div style={{ fontSize: '0.72rem', color: '#92400E', fontWeight: 600, marginTop: 4 }}>
                        {hist.rating ? `${'★'.repeat(hist.rating)} ` : ''}
                        {hist.timesCooked > 0
                          ? `Cooked ${hist.timesCooked}×`
                          : ''}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className={`btn btn-sm ${inWeek ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flexShrink: 0 }}
                    onClick={() => onToggleInWeek(recipe.id)}
                  >
                    {inWeek ? <Check size={14} /> : <CalendarPlus size={14} />}
                    {inWeek ? 'In Week' : 'Add'}
                  </button>
                </div>
              </article>
            );
          }

          return (
            <div
              key={recipe.id}
              className="card"
              style={{ overflow: 'hidden' }}
              onTouchStart={handleTouchStart}
              onTouchEnd={(e) => handleTouchEnd(recipe.id, e)}
            >
              <div style={{ display: 'flex', gap: 12, padding: 10 }}>
                <div
                  style={{ position: 'relative', width: 104, height: 88, borderRadius: 12, overflow: 'hidden', flexShrink: 0, cursor: 'pointer' }}
                  onClick={() => onOpenRecipe(recipe)}
                >
                  <img
                    src={recipe.imageUrl}
                    alt={recipe.title}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 5 }}>
                    <div
                      style={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.25, cursor: 'pointer' }}
                      onClick={() => onOpenRecipe(recipe)}
                    >
                      {recipe.title}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="star-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => onToggleHidden(recipe.id)}
                        aria-label={`Hide ${recipe.title}`}
                        title="Hide / Archive recipe"
                      >
                        <EyeOff size={13} />
                      </button>
                      <button
                        type="button"
                        className={`star-btn ${starred ? 'starred' : ''}`}
                        style={{ width: 28, height: 28 }}
                        onClick={() => onToggleFavorite(recipe.id)}
                        aria-label={starred ? 'Remove from favorites' : 'Favorite recipe'}
                      >
                        <Star size={14} fill={starred ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 4, display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                    <span>{recipe.cuisine}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: 'var(--accent)', fontWeight: 600 }}>
                      <Flame size={12} /> {recipe.activeMin}m active
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={12} /> {recipe.totalMin}m total
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 6, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${inWeek ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => onToggleInWeek(recipe.id)}
                    >
                      {inWeek ? <Check size={13} /> : <CalendarPlus size={13} />}
                      {inWeek ? 'In Week' : 'Add to Week'}
                    </button>
                    {comfort && <span className="badge badge-coral">Comfort Food</span>}
                    {kidFriendly && <span className="badge badge-amber">Kid-Friendly</span>}
                    {vegetarian && <span className="badge badge-green">Vegetarian</span>}
                    {!vegetarian && extraHealthy && <span className="badge badge-green">Extra Healthy</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Collapsible Hidden / Archived Recipes Drawer */}
      {archivedRecipes.length > 0 && (
        <div className="card" style={{ overflow: 'hidden', marginTop: 18 }}>
          <button
            type="button"
            onClick={() => setShowHiddenDrawer((v) => !v)}
            style={{
              width: '100%',
              border: 'none',
              background: 'var(--surface-muted)',
              color: 'var(--text-secondary)',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontFamily: 'inherit',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <span>Hidden Recipes ({archivedRecipes.length})</span>
            {showHiddenDrawer ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showHiddenDrawer && (
            <div style={{ padding: '6px 14px 10px' }}>
              {archivedRecipes.map((r, idx) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '9px 0',
                    borderBottom: idx < archivedRecipes.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {r.title}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onToggleHidden(r.id)}
                  >
                    <Eye size={13} /> Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
