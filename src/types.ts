export type Storefront = 'amazon_grocery' | 'amazon_fresh' | 'whole_foods';

export type AisleCategory =
  | 'Produce'
  | 'Protein'
  | 'Grains & Legumes'
  | 'Dairy & Refrigerated'
  | 'Oils & Vinegars'
  | 'Spices & Seasonings'
  | 'Sauces & Condiments'
  | 'Produce & Aromatics'
  | 'Pantry & Canned'
  | 'Household & Extras';

export interface RecipeIngredient {
  name: string;
  amount: number;
  unit: string;
  category: AisleCategory | string;
  notes?: string;
}

export interface RecipeStep {
  instruction: string;
  isUnattended?: boolean;
  durationMin?: number;
}

export interface Recipe {
  id: string;
  title: string;
  cuisine: 'Mediterranean' | 'Mexican' | 'Italian' | 'Thai' | 'Indian' | 'American' | string;
  cookingStyle: string;
  activeMin: number;
  totalMin: number;
  servings: number;
  dietaryNotes: string;
  imageUrl: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
}

export interface PantryItem {
  id: string;
  ingredient: string;
  category: string;
  inPantry: boolean;
  typicalUnit: string;
  preferredAsin: string;
  preferredUrl: string;
  storefront: Storefront | '';
}

export interface WeeklySlot {
  slot: string; // e.g., "Dinner 1"
  recipeId: string;
  servings: number;
  status: 'Planned' | 'Cooked' | 'Skipped';
  proteinOverride?: string;
  locked?: boolean;
}

export interface ExtraShoppingItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  checked: boolean;
}

export interface ConsolidatedShoppingItem {
  key: string;
  name: string;
  category: string;
  displayQuantity: string;
  cartQuantity: number;
  usedIn: string[]; // Recipe titles or IDs
  inPantry: boolean;
  overriddenToBuy: boolean;
  pantryItemId?: string;
  preferredAsin?: string;
  preferredUrl?: string;
  storefront?: Storefront | '';
  isExtra?: boolean;
  extraId?: string;
}

export interface AppSettings {
  storefront: Storefront;
  defaultServings: number;
  dinnersPerWeek: number;
  appsScriptUrl: string;
  spreadsheetId: string;
}

export interface SyncState {
  mode: 'local-api' | 'apps-script' | 'offline-cache';
  syncing: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

export interface CookHistoryEntry {
  timesCooked: number;
  lastCookedAt: string; // ISO date string YYYY-MM-DD
  rating?: number; // 1-5
  notes?: string;
}

export interface AppDatabase {
  recipes: Recipe[];
  pantry: PantryItem[];
  weeklyPlan: WeeklySlot[];
  extras: ExtraShoppingItem[];
}
