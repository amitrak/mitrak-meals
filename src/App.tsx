import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Cloud,
  CloudOff,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  AppSettings,
  ConsolidatedShoppingItem,
  CookHistoryEntry,
  ExtraShoppingItem,
  PantryItem,
  Recipe,
  Storefront,
  SyncState,
  WeeklySlot,
} from './types';
import { APP_NAME, REPO_URL, isDemoMode } from './lib/config';
import { buildConsolidatedShoppingList } from './lib/shopping';
import {
  DEFAULT_APPS_SCRIPT_URL,
  DEFAULT_SPREADSHEET_ID,
  fetchSheetState,
  syncAddRecipe,
  syncPantryToggle,
  syncPreferredProduct,
  syncWeeklyPlan,
} from './lib/sheetsApi';
import { ThisWeekTab, type WeekOffset } from './components/ThisWeekTab';
import type { ShopScope } from './components/ShopTab';

const ShopTab = lazy(() => import('./components/ShopTab').then((m) => ({ default: m.ShopTab })));
const PantryTab = lazy(() => import('./components/PantryTab').then((m) => ({ default: m.PantryTab })));
const RecipesSettingsTab = lazy(() =>
  import('./components/RecipesSettingsTab').then((m) => ({ default: m.RecipesSettingsTab }))
);
const CookingModal = lazy(() =>
  import('./components/CookingModal').then((m) => ({ default: m.CookingModal }))
);
const SaveAsinModal = lazy(() =>
  import('./components/SaveAsinModal').then((m) => ({ default: m.SaveAsinModal }))
);
const AddRecipeModal = lazy(() =>
  import('./components/AddRecipeModal').then((m) => ({ default: m.AddRecipeModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);

type TabKey = 'week' | 'shop' | 'pantry' | 'recipes';

const STORAGE_KEYS = {
  settings: 'hearth_settings_v1',
  extras: 'hearth_extras_v1',
  checked: 'hearth_checked_v1',
  overrides: 'hearth_overrides_v1',
  cache: 'hearth_db_cache_v2',
  favorites: 'hearth_favorites_v1',
  hidden: 'hearth_hidden_v1',
  upcoming: 'hearth_upcoming_weeks_v1',
  cookHistory: 'hearth_cook_history_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const demoMode = useMemo(() => isDemoMode(), []);
  const [tab, setTab] = useState<TabKey>('week');
  const [weekOffset, setWeekOffset] = useState<WeekOffset>(0);
  const [shopScope, setShopScope] = useState<ShopScope>('all');

  const cachedDb = useMemo(
    () =>
      loadJson<{ recipes: Recipe[]; pantry: PantryItem[]; weeklyPlan: WeeklySlot[] }>(STORAGE_KEYS.cache, {
        recipes: [],
        pantry: [],
        weeklyPlan: [],
      }),
    []
  );

  const [recipes, setRecipes] = useState<Recipe[]>(cachedDb.recipes);
  const [pantry, setPantry] = useState<PantryItem[]>(cachedDb.pantry);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklySlot[]>(cachedDb.weeklyPlan);

  const [settings, setSettings] = useState<AppSettings>(() =>
    loadJson<AppSettings>(STORAGE_KEYS.settings, {
      storefront: 'amazon_grocery',
      defaultServings: 4,
      dinnersPerWeek: 4,
      appsScriptUrl: import.meta.env.VITE_APPS_SCRIPT_URL || DEFAULT_APPS_SCRIPT_URL,
      spreadsheetId: DEFAULT_SPREADSHEET_ID,
    })
  );

  const [extras, setExtras] = useState<ExtraShoppingItem[]>(() =>
    loadJson<ExtraShoppingItem[]>(STORAGE_KEYS.extras, [])
  );
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEYS.checked, {})
  );
  const [pantryOverrides, setPantryOverrides] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEYS.overrides, {})
  );
  const [favorites, setFavorites] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEYS.favorites, {})
  );
  const [hiddenRecipes, setHiddenRecipes] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEYS.hidden, {})
  );
  const [upcomingWeeks, setUpcomingWeeks] = useState<Record<'1' | '2', WeeklySlot[]>>(() =>
    loadJson<Record<'1' | '2', WeeklySlot[]>>(STORAGE_KEYS.upcoming, { '1': [], '2': [] })
  );
  const [cookHistory, setCookHistory] = useState<Record<string, CookHistoryEntry>>(() =>
    loadJson<Record<string, CookHistoryEntry>>(STORAGE_KEYS.cookHistory, {})
  );

  const [syncState, setSyncState] = useState<SyncState>({
    mode: 'local-api',
    syncing: false,
    lastSyncedAt: null,
    error: null,
  });

  const [toast, setToast] = useState<{ msg: string; onUndo?: () => void } | null>(null);
  const [cookingContext, setCookingContext] = useState<{
    recipe: Recipe;
    slotIndex?: number;
    servings: number;
  } | null>(null);
  const [asinModalTarget, setAsinModalTarget] = useState<{
    id?: string;
    name: string;
    category: string;
    asin?: string;
    url?: string;
  } | null>(null);
  const [showAddRecipe, setShowAddRecipe] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const showToast = useCallback((msg: string, onUndo?: () => void) => {
    setToast({ msg, onUndo });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, onUndo ? 7500 : 2600);
  }, []);

  // Persist local UI preferences & offline cache
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.extras, JSON.stringify(extras));
  }, [extras]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.checked, JSON.stringify(checkedMap));
  }, [checkedMap]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.overrides, JSON.stringify(pantryOverrides));
  }, [pantryOverrides]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.hidden, JSON.stringify(hiddenRecipes));
  }, [hiddenRecipes]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.upcoming, JSON.stringify(upcomingWeeks));
  }, [upcomingWeeks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.cookHistory, JSON.stringify(cookHistory));
  }, [cookHistory]);

  useEffect(() => {
    if (!recipes.length) return;
    const save = () => {
      try {
        localStorage.setItem(STORAGE_KEYS.cache, JSON.stringify({ recipes, pantry, weeklyPlan }));
      } catch {
        // Ignore quota errors
      }
    };
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(save, { timeout: 1500 });
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(save, 0);
    return () => clearTimeout(timer);
  }, [recipes, pantry, weeklyPlan]);

  // Live Google Sheets sync on load (via Cloudflare Edge SWR), or Demo/Local Mode
  const loadSeedFallback = useCallback(async () => {
    const seed = await import('./data/seedData');
    setRecipes((prev) => (prev.length ? prev : seed.SEED_RECIPES));
    setPantry((prev) => (prev.length ? prev : seed.SEED_PANTRY));
    setWeeklyPlan((prev) => (prev.length ? prev : seed.SEED_WEEKLY_PLAN));
  }, []);

  const handleResetDemo = useCallback(async () => {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    const seed = await import('./data/seedData');
    setRecipes(seed.SEED_RECIPES);
    setPantry(seed.SEED_PANTRY);
    setWeeklyPlan(seed.SEED_WEEKLY_PLAN);
    setExtras([]);
    setCheckedMap({});
    setPantryOverrides({});
    setFavorites({});
    setHiddenRecipes({});
    setUpcomingWeeks({ '1': [], '2': [] });
    setCookHistory({});
    showToast('Demo reset to fresh starter data');
  }, [showToast]);

  const pullFromSheets = useCallback(
    async (forceFresh = false) => {
      if (demoMode || !settings.appsScriptUrl) {
        await loadSeedFallback();
        setSyncState({
          mode: 'offline-cache',
          syncing: false,
          lastSyncedAt: null,
          error: null,
        });
        return;
      }

      setSyncState((prev) => ({ ...prev, syncing: true, error: null }));
      try {
        const { data, mode } = await fetchSheetState(settings.appsScriptUrl, forceFresh);
        if (data.recipes?.length) setRecipes(data.recipes);
        if (data.pantry?.length) setPantry(data.pantry);
        if (data.weeklyPlan?.length) {
          setWeeklyPlan((prev) => {
            const prevById = new Map(prev.map((s) => [s.recipeId, s]));
            return data.weeklyPlan.map((slot) => {
              const match = prevById.get(slot.recipeId);
              return match
                ? { ...slot, locked: match.locked, proteinOverride: match.proteinOverride }
                : slot;
            });
          });
        }
        setSyncState({
          mode,
          syncing: false,
          lastSyncedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
          error: null,
        });
      } catch (err) {
        await loadSeedFallback().catch(() => {});
        setSyncState((prev) => ({
          ...prev,
          mode: 'offline-cache',
          syncing: false,
          error: err instanceof Error ? err.message : 'Sync unavailable',
        }));
      }
    },
    [demoMode, loadSeedFallback, settings.appsScriptUrl]
  );

  useEffect(() => {
    pullFromSheets(false);
  }, [pullFromSheets]);

  // Active plan for the selected week (0 = This Week synced to Sheet, 1 = Next Week, 2 = In 2 Weeks)
  const displayedWeeklyPlan = useMemo(() => {
    if (weekOffset === 0) return weeklyPlan;
    return upcomingWeeks[String(weekOffset) as '1' | '2'] || [];
  }, [weekOffset, weeklyPlan, upcomingWeeks]);

  // Consolidated Shopping List derived from active dinners (or selected split-order batch) + pantry + extras
  const scopedWeeklyPlan = useMemo(() => {
    if (shopScope === 'first_half') return displayedWeeklyPlan.slice(0, 2);
    if (shopScope === 'second_half') return displayedWeeklyPlan.slice(2);
    return displayedWeeklyPlan;
  }, [displayedWeeklyPlan, shopScope]);

  const scopedDinnerTitles = useMemo(() => {
    const rMap = new Map(recipes.map((r) => [r.id, r.title]));
    return scopedWeeklyPlan.map((s) => rMap.get(s.recipeId) || s.recipeId);
  }, [recipes, scopedWeeklyPlan]);

  const { toBuy, inPantry } = useMemo(
    () => buildConsolidatedShoppingList(scopedWeeklyPlan, recipes, pantry, extras, pantryOverrides),
    [scopedWeeklyPlan, recipes, pantry, extras, pantryOverrides]
  );

  const uncheckedToBuyCount = toBuy.filter((i) => !checkedMap[i.key]).length;

  // Build rows to mirror into the Google Sheet's Shopping_List tab
  const buildSheetShoppingRows = useCallback(
    (nextPlan: WeeklySlot[], nextPantry: PantryItem[]) => {
      const { toBuy: b, inPantry: p } = buildConsolidatedShoppingList(
        nextPlan,
        recipes,
        nextPantry,
        extras,
        pantryOverrides
      );
      return [...b, ...p].map((item) => [
        item.name,
        item.category,
        item.displayQuantity,
        item.usedIn.join('; '),
        item.inPantry && !item.overriddenToBuy ? 'TRUE' : 'FALSE',
        item.inPantry && !item.overriddenToBuy ? 'Have It' : 'Buy',
        item.preferredAsin ? `ASIN: ${item.preferredAsin}` : 'Buy on Amazon Grocery',
      ]);
    },
    [extras, pantryOverrides, recipes]
  );

  const persistWeeklyPlan = useCallback(
    async (nextPlan: WeeklySlot[], toastMsg?: string, targetOffset: WeekOffset = weekOffset) => {
      const renumbered = nextPlan.map((s, idx) => ({ ...s, slot: `Dinner ${idx + 1}` }));
      if (targetOffset === 0) {
        setWeeklyPlan(renumbered);
        if (toastMsg) showToast(toastMsg);
        if (demoMode || !settings.appsScriptUrl) return;
        setSyncState((prev) => ({ ...prev, syncing: true }));
        try {
          const rows = buildSheetShoppingRows(renumbered, pantry);
          if (renumbered.length > 0) {
            await syncWeeklyPlan(renumbered, rows, settings.appsScriptUrl);
          }
          setSyncState((prev) => ({
            ...prev,
            syncing: false,
            lastSyncedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
            error: null,
          }));
        } catch (err) {
          setSyncState((prev) => ({
            ...prev,
            syncing: false,
            error: err instanceof Error ? err.message : 'Failed to sync plan',
          }));
        }
      } else {
        setUpcomingWeeks((prev) => ({
          ...prev,
          [String(targetOffset) as '1' | '2']: renumbered,
        }));
        if (toastMsg) showToast(toastMsg);
      }
    },
    [buildSheetShoppingRows, pantry, settings.appsScriptUrl, showToast, weekOffset]
  );

  const handleToggleFavorite = (recipeId: string) => {
    setFavorites((prev) => {
      const nextVal = !prev[recipeId];
      showToast(nextVal ? 'Added to Favorites ★' : 'Removed from Favorites');
      return { ...prev, [recipeId]: nextVal };
    });
  };

  const handleMarkMealCooked = (recipeId: string, slotIndex?: number) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    setCookHistory((prev) => {
      const existing = prev[recipeId];
      return {
        ...prev,
        [recipeId]: {
          ...existing,
          timesCooked: (existing?.timesCooked || 0) + 1,
          lastCookedAt: todayIso,
        },
      };
    });
    if (slotIndex !== undefined) {
      const next = displayedWeeklyPlan.map((s, i) =>
        i === slotIndex ? { ...s, status: 'Cooked' as const } : s
      );
      persistWeeklyPlan(next, 'Marked meal as cooked!');
    } else {
      showToast('Marked meal as cooked!');
    }
  };

  const handleSaveRecipeFeedback = (recipeId: string, rating: number | undefined, notes: string) => {
    setCookHistory((prev) => {
      const existing = prev[recipeId];
      return {
        ...prev,
        [recipeId]: {
          timesCooked: existing?.timesCooked || 0,
          lastCookedAt: existing?.lastCookedAt || new Date().toISOString().slice(0, 10),
          rating,
          notes,
        },
      };
    });
    showToast('Saved rating & notes!');
  };

  const handleToggleHidden = (recipeId: string) => {
    setHiddenRecipes((prev) => {
      const nextVal = !prev[recipeId];
      showToast(nextVal ? 'Recipe hidden (restore at bottom of Recipes)' : 'Recipe restored!');
      return { ...prev, [recipeId]: nextVal };
    });
  };

  const handleSwapSlot = (slotIndex: number, recipeId: string) => {
    const next = displayedWeeklyPlan.map((s, idx) =>
      idx === slotIndex ? { ...s, recipeId, status: 'Planned' as const, proteinOverride: undefined } : s
    );
    persistWeeklyPlan(next, weekOffset === 0 ? 'Swapped dinner & synced to Sheet' : 'Swapped upcoming dinner');
  };

  const handleAddDinnerToWeek = (recipeId: string) => {
    const next: WeeklySlot[] = [
      ...displayedWeeklyPlan,
      {
        slot: `Dinner ${displayedWeeklyPlan.length + 1}`,
        recipeId,
        servings: settings.defaultServings,
        status: 'Planned',
      },
    ];
    persistWeeklyPlan(
      next,
      weekOffset === 0 ? 'Added dinner to This Week' : weekOffset === 1 ? 'Added to Next Week' : 'Added to In 2 Weeks'
    );
  };

  const handleRemoveSlot = (slotIndex: number) => {
    const previousPlan = displayedWeeklyPlan;
    const offsetSnapshot = weekOffset;
    const next = displayedWeeklyPlan.filter((_, idx) => idx !== slotIndex);
    persistWeeklyPlan(next);
    showToast('Removed dinner from week', () => {
      persistWeeklyPlan(previousPlan, 'Restored dinner!', offsetSnapshot);
    });
  };

  const handleToggleLockSlot = (slotIndex: number) => {
    const next = displayedWeeklyPlan.map((s, idx) =>
      idx === slotIndex ? { ...s, locked: !s.locked } : s
    );
    const nowLocked = next[slotIndex]?.locked;
    persistWeeklyPlan(next, nowLocked ? 'Dinner locked 🔒' : 'Dinner unlocked');
  };

  const handleToggleLockAll = () => {
    const allLocked = displayedWeeklyPlan.length > 0 && displayedWeeklyPlan.every((s) => s.locked);
    const next = displayedWeeklyPlan.map((s) => ({ ...s, locked: !allLocked }));
    persistWeeklyPlan(next, !allLocked ? 'Week locked 🔒 (protected from edits)' : 'Week unlocked');
  };

  const handleToggleRecipeInWeek = (recipeId: string) => {
    const existingIdx = displayedWeeklyPlan.findIndex((s) => s.recipeId === recipeId);
    if (existingIdx !== -1) {
      handleRemoveSlot(existingIdx);
    } else {
      handleAddDinnerToWeek(recipeId);
    }
  };

  const handleChangeServings = (slotIndex: number, servings: number) => {
    const next = displayedWeeklyPlan.map((s, idx) => (idx === slotIndex ? { ...s, servings } : s));
    persistWeeklyPlan(next);
  };

  const handleChangeProtein = (slotIndex: number, proteinOverride?: string) => {
    const next = displayedWeeklyPlan.map((s, idx) =>
      idx === slotIndex ? { ...s, proteinOverride } : s
    );
    persistWeeklyPlan(next, proteinOverride ? `Swapped protein to ${proteinOverride}` : 'Reset to default protein');
  };

  const handlePromoteWeekToCurrent = () => {
    if (weekOffset === 0) return;
    const promoted = displayedWeeklyPlan;
    if (weekOffset === 1) {
      setUpcomingWeeks((prev) => ({ '1': prev['2'], '2': [] }));
    } else {
      setUpcomingWeeks((prev) => ({ ...prev, '2': [] }));
    }
    setWeekOffset(0);
    setCheckedMap({});
    persistWeeklyPlan(promoted, 'Moved to This Week & synced to Sheet!', 0);
  };

  const handleSuggestFreshWeek = () => {
    const previousPlan = displayedWeeklyPlan;
    const offsetSnapshot = weekOffset;
    const targetCount = Math.max(settings.dinnersPerWeek || 4, displayedWeeklyPlan.length);

    // Keep all locked slots intact!
    const lockedByIndex = new Map<number, WeeklySlot>();
    const lockedIds = new Set<string>();
    const lockedCuisines = new Set<string>();
    const recipeMap = new Map(recipes.map((r) => [r.id, r]));

    displayedWeeklyPlan.forEach((slot, idx) => {
      if (slot.locked) {
        lockedByIndex.set(idx, slot);
        lockedIds.add(slot.recipeId);
        const rec = recipeMap.get(slot.recipeId);
        if (rec) lockedCuisines.add(rec.cuisine);
      }
    });

    const slotsToFill = targetCount - lockedByIndex.size;
    if (slotsToFill <= 0) {
      showToast('All dinners are locked 🔒');
      return;
    }

    const currentIds = new Set(displayedWeeklyPlan.map((s) => s.recipeId));
    const pool = recipes.filter((r) => !hiddenRecipes[r.id] && !lockedIds.has(r.id)).sort(() => Math.random() - 0.5);
    const chosen: Recipe[] = [];
    const usedCuisines = new Set(lockedCuisines);

    for (const r of pool) {
      if (chosen.length >= slotsToFill) break;
      if (!currentIds.has(r.id) && !usedCuisines.has(r.cuisine)) {
        chosen.push(r);
        usedCuisines.add(r.cuisine);
      }
    }
    for (const r of pool) {
      if (chosen.length >= slotsToFill) break;
      if (!chosen.some((c) => c.id === r.id)) {
        chosen.push(r);
      }
    }

    const nextPlan: WeeklySlot[] = [];
    let chosenIdx = 0;
    for (let i = 0; i < targetCount; i++) {
      if (lockedByIndex.has(i)) {
        nextPlan.push(lockedByIndex.get(i)!);
      } else if (chosen[chosenIdx]) {
        nextPlan.push({
          slot: `Dinner ${i + 1}`,
          recipeId: chosen[chosenIdx].id,
          servings: settings.defaultServings,
          status: 'Planned',
          locked: false,
        });
        chosenIdx += 1;
      }
    }

    if (weekOffset === 0 && lockedByIndex.size === 0) setCheckedMap({});
    persistWeeklyPlan(nextPlan);
    showToast('Suggested new meals', () => {
      persistWeeklyPlan(previousPlan, 'Undid suggestions!', offsetSnapshot);
    });
  };

  const handleTogglePantry = async (id: string, nextVal: boolean) => {
    const nextPantry = pantry.map((p) => (p.id === id ? { ...p, inPantry: nextVal } : p));
    setPantry(nextPantry);
    if (demoMode || !settings.appsScriptUrl) return;
    setSyncState((prev) => ({ ...prev, syncing: true }));
    try {
      await syncPantryToggle(id, nextVal, settings.appsScriptUrl);
      setSyncState((prev) => ({
        ...prev,
        syncing: false,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        error: null,
      }));
    } catch (err) {
      setSyncState((prev) => ({
        ...prev,
        syncing: false,
        error: err instanceof Error ? err.message : 'Toggle sync failed',
      }));
    }
  };

  const handleSavePreferredProduct = async (payload: {
    preferredAsin: string;
    preferredUrl: string;
    storefront: Storefront;
  }) => {
    if (!asinModalTarget) return;
    setSyncState((prev) => ({ ...prev, syncing: true }));
    try {
      const res = await syncPreferredProduct(
        {
          id: asinModalTarget.id,
          ingredient: asinModalTarget.name,
          category: asinModalTarget.category,
          preferredAsin: payload.preferredAsin,
          preferredUrl: payload.preferredUrl,
          storefront: payload.storefront,
        },
        settings.appsScriptUrl
      );

      setPantry((prev) => {
        const exists = prev.some(
          (p) => p.id === (res.id || asinModalTarget.id) || p.ingredient.toLowerCase() === asinModalTarget.name.toLowerCase()
        );
        if (exists) {
          return prev.map((p) =>
            p.id === (res.id || asinModalTarget.id) || p.ingredient.toLowerCase() === asinModalTarget.name.toLowerCase()
              ? { ...p, ...payload }
              : p
          );
        }
        return [
          ...prev,
          {
            id: res.id || `P${prev.length + 1}`,
            ingredient: asinModalTarget.name,
            category: asinModalTarget.category,
            inPantry: false,
            typicalUnit: 'Unit',
            ...payload,
          },
        ];
      });

      setSyncState((prev) => ({
        ...prev,
        syncing: false,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        error: null,
      }));
      showToast(payload.preferredAsin ? `Saved ASIN ${payload.preferredAsin} to Sheet` : 'Updated product link in Sheet');
    } catch (err) {
      setSyncState((prev) => ({
        ...prev,
        syncing: false,
        error: err instanceof Error ? err.message : 'Failed to save ASIN',
      }));
      showToast('Saved locally (Sheet sync offline)');
    }
  };

  const handleAddRecipe = async (newRecipe: Omit<Recipe, 'id'>) => {
    if (demoMode || !settings.appsScriptUrl) {
      const saved: Recipe = { ...newRecipe, id: `R${recipes.length + 1}` };
      setRecipes((prev) => [...prev, saved]);
      showToast(`Added "${saved.title}" locally!`);
      return;
    }
    setSyncState((prev) => ({ ...prev, syncing: true }));
    try {
      const saved = await syncAddRecipe(newRecipe, settings.appsScriptUrl);
      setRecipes((prev) => [...prev, saved]);
      setSyncState((prev) => ({
        ...prev,
        syncing: false,
        lastSyncedAt: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        error: null,
      }));
      showToast(`Added "${saved.title}" to Google Sheet!`);
    } catch (err) {
      setSyncState((prev) => ({ ...prev, syncing: false }));
      throw err;
    }
  };

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="top-header">
        <div className="brand-group">
          <div className="brand-mark">
            <UtensilsCrossed size={18} />
          </div>
          <div>
            <h1 className="brand-title">{APP_NAME}</h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className={`sync-pill ${syncState.error ? 'error' : 'synced'}`}
            onClick={() => pullFromSheets(true)}
            title={
              demoMode
                ? 'Interactive Demo Mode — changes stay in your browser'
                : syncState.error || 'Synced with Google Sheets — tap to refresh'
            }
          >
            {syncState.syncing ? (
              <RefreshCw size={13} className="spin" />
            ) : syncState.error ? (
              <CloudOff size={13} />
            ) : (
              <Cloud size={14} />
            )}
            <span>
              {demoMode
                ? 'Demo Mode'
                : !settings.appsScriptUrl
                ? 'Local Mode'
                : syncState.syncing
                ? 'Syncing...'
                : syncState.error
                ? 'Cached'
                : syncState.lastSyncedAt
                ? `Synced ${syncState.lastSyncedAt}`
                : 'Sheets Live'}
            </span>
          </button>

          <button
            type="button"
            className="icon-btn"
            style={{ width: 34, height: 34, borderRadius: 999 }}
            onClick={() => setShowSettings(true)}
            aria-label="Settings & Sync"
            title="Settings & Sync"
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      {demoMode && (
        <div
          style={{
            background: '#E8F3EE',
            borderBottom: '1px solid #C7E2D5',
            color: '#1B4332',
            fontSize: '0.78rem',
            padding: '7px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span>
            <strong>Interactive Demo</strong> — edits stay in your browser.
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={handleResetDemo}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#1B4332',
                fontWeight: 700,
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0,
                fontSize: '0.78rem',
              }}
            >
              Reset
            </button>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: '#1B4332',
                fontWeight: 700,
                textDecoration: 'none',
                background: '#FFFFFF',
                border: '1px solid #B7D9C8',
                padding: '2px 8px',
                borderRadius: 999,
              }}
            >
              Build your own →
            </a>
          </span>
        </div>
      )}

      {/* Active Tab Content */}
      <main className="main-content">
        {tab === 'week' && (
          <ThisWeekTab
            weekOffset={weekOffset}
            onChangeWeekOffset={setWeekOffset}
            weeklyPlan={displayedWeeklyPlan}
            recipes={recipes}
            pantry={pantry}
            favorites={favorites}
            hiddenRecipes={hiddenRecipes}
            onToggleFavorite={handleToggleFavorite}
            onToggleLockSlot={handleToggleLockSlot}
            onToggleLockAll={handleToggleLockAll}
            onSwapSlot={handleSwapSlot}
            onAddDinnerToWeek={handleAddDinnerToWeek}
            onRemoveSlot={handleRemoveSlot}
            onChangeServings={handleChangeServings}
            onSuggestFreshWeek={handleSuggestFreshWeek}
            onPromoteWeekToCurrent={weekOffset > 0 ? handlePromoteWeekToCurrent : undefined}
            onOpenCook={(slotIndex) => {
              const slot = displayedWeeklyPlan[slotIndex];
              const recipe = recipes.find((r) => r.id === slot?.recipeId);
              if (recipe) {
                setCookingContext({ recipe, slotIndex, servings: slot.servings || 4 });
              }
            }}
          />
        )}

        <Suspense fallback={null}>
          {tab === 'shop' && (
            <ShopTab
              toBuy={toBuy}
              inPantry={inPantry}
              checkedMap={checkedMap}
              storefront={settings.storefront}
              shopScope={shopScope}
              dinnersPerWeek={displayedWeeklyPlan.length}
              scopedDinnerTitles={scopedDinnerTitles}
              onChangeShopScope={setShopScope}
              onChangeStorefront={(sf) => setSettings((s) => ({ ...s, storefront: sf }))}
              onToggleChecked={(key) => setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }))}
              onOverridePantry={(key) => {
                setPantryOverrides((prev) => ({ ...prev, [key]: true }));
                showToast('Moved to Buy list');
              }}
              onAddExtra={(name, quantity) => {
                setExtras((prev) => [
                  ...prev,
                  { id: String(Date.now()), name, quantity, category: 'Household & Extras', checked: false },
                ]);
                showToast(`Added ${name} to Shop list`);
              }}
              onRemoveExtra={(extraId) => setExtras((prev) => prev.filter((e) => e.id !== extraId))}
              onOpenSaveAsin={(item: ConsolidatedShoppingItem) =>
                setAsinModalTarget({
                  id: item.pantryItemId,
                  name: item.name,
                  category: item.category,
                  asin: item.preferredAsin,
                  url: item.preferredUrl,
                })
              }
              onClearChecked={() => setCheckedMap({})}
            />
          )}

          {tab === 'pantry' && (
            <PantryTab
              pantry={pantry}
              onTogglePantry={handleTogglePantry}
              onEditPreferred={(item) =>
                setAsinModalTarget({
                  id: item.id,
                  name: item.ingredient,
                  category: item.category,
                  asin: item.preferredAsin,
                  url: item.preferredUrl,
                })
              }
            />
          )}

          {tab === 'recipes' && (
            <RecipesSettingsTab
              recipes={recipes}
              pantry={pantry}
              weeklyPlan={displayedWeeklyPlan}
              favorites={favorites}
              hiddenRecipes={hiddenRecipes}
              cookHistory={cookHistory}
              onOpenRecipe={(recipe) => setCookingContext({ recipe, servings: settings.defaultServings })}
              onToggleFavorite={handleToggleFavorite}
              onToggleHidden={handleToggleHidden}
              onToggleInWeek={handleToggleRecipeInWeek}
              onOpenAddRecipe={() => setShowAddRecipe(true)}
            />
          )}
        </Suspense>
      </main>

      {/* Bottom 4-Tab Navigation */}
      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-item ${tab === 'week' ? 'active' : ''}`}
          onClick={() => setTab('week')}
        >
          <span className="nav-icon-wrap">
            <CalendarDays size={20} />
          </span>
          <span>This Week</span>
        </button>

        <button
          type="button"
          className={`nav-item ${tab === 'shop' ? 'active' : ''}`}
          onClick={() => setTab('shop')}
        >
          <span className="nav-icon-wrap">
            <ShoppingBag size={20} />
            {uncheckedToBuyCount > 0 && <span className="nav-badge">{uncheckedToBuyCount}</span>}
          </span>
          <span>Shop</span>
        </button>

        <button
          type="button"
          className={`nav-item ${tab === 'pantry' ? 'active' : ''}`}
          onClick={() => setTab('pantry')}
        >
          <span className="nav-icon-wrap">
            <Package size={20} />
          </span>
          <span>Pantry</span>
        </button>

        <button
          type="button"
          className={`nav-item ${tab === 'recipes' ? 'active' : ''}`}
          onClick={() => setTab('recipes')}
        >
          <span className="nav-icon-wrap">
            <BookOpen size={20} />
          </span>
          <span>Recipes</span>
        </button>
      </nav>

      {/* Modals */}
      <Suspense fallback={null}>
        {cookingContext && (
          <CookingModal
            recipe={cookingContext.recipe}
            servings={cookingContext.servings}
            status={
              cookingContext.slotIndex !== undefined
                ? displayedWeeklyPlan[cookingContext.slotIndex]?.status
                : undefined
            }
            proteinOverride={
              cookingContext.slotIndex !== undefined
                ? displayedWeeklyPlan[cookingContext.slotIndex]?.proteinOverride
                : undefined
            }
            history={cookHistory[cookingContext.recipe.id]}
            pantry={pantry}
            onChangeServings={(serv) => {
              setCookingContext((prev) => (prev ? { ...prev, servings: serv } : null));
              if (cookingContext.slotIndex !== undefined) {
                handleChangeServings(cookingContext.slotIndex, serv);
              }
            }}
            onChangeProtein={
              cookingContext.slotIndex !== undefined
                ? (proteinName) => handleChangeProtein(cookingContext.slotIndex!, proteinName)
                : undefined
            }
            onMarkCooked={() => handleMarkMealCooked(cookingContext.recipe.id, cookingContext.slotIndex)}
            onSaveFeedback={(rating, notes) =>
              handleSaveRecipeFeedback(cookingContext.recipe.id, rating, notes)
            }
            onClose={() => setCookingContext(null)}
          />
        )}

        {asinModalTarget && (
          <SaveAsinModal
            ingredientName={asinModalTarget.name}
            category={asinModalTarget.category}
            initialAsin={asinModalTarget.asin}
            initialUrl={asinModalTarget.url}
            defaultStorefront={settings.storefront}
            onSave={handleSavePreferredProduct}
            onClose={() => setAsinModalTarget(null)}
          />
        )}

        {showAddRecipe && (
          <AddRecipeModal onAdd={handleAddRecipe} onClose={() => setShowAddRecipe(false)} />
        )}

        {showSettings && (
          <SettingsModal
            settings={settings}
            syncState={syncState}
            onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
            onSyncNow={() => pullFromSheets(true)}
            onClose={() => setShowSettings(false)}
          />
        )}
      </Suspense>

      {toast && (
        <div className="toast" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span>{toast.msg}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.onUndo;
                setToast(null);
                fn?.();
              }}
              style={{
                border: 'none',
                background: '#95D5B2',
                color: '#1B4332',
                fontWeight: 700,
                fontSize: '0.78rem',
                padding: '4px 10px',
                borderRadius: 999,
                cursor: 'pointer',
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
