import type {
  ConsolidatedShoppingItem,
  ExtraShoppingItem,
  PantryItem,
  Recipe,
  WeeklySlot,
} from '../types';

export const AISLE_ORDER = [
  'Produce',
  'Produce & Aromatics',
  'Protein',
  'Dairy & Refrigerated',
  'Grains & Legumes',
  'Pantry & Canned',
  'Sauces & Condiments',
  'Oils & Vinegars',
  'Spices & Seasonings',
  'Household & Extras',
];

// Product-form tokens that MUST match on both sides — prevents "Avocado" merging with "Avocado oil",
// "Garlic" with "Garlic powder", "Rice" with "Rice vinegar" / "Rice noodles", "Chicken" with "Chicken broth", etc.
const FORM_TOKENS = new Set([
  'oil',
  'vinegar',
  'powder',
  'sauce',
  'paste',
  'broth',
  'stock',
  'milk',
  'butter',
  'noodle',
  'cake',
  'flake',
  'seed',
  'jam',
  'syrup',
  'pita',
  'bread',
  'tortilla',
  'wrap',
  'panko',
  'breadcrumb',
  'yogurt',
  'pesto',
  'thigh',
  'breast',
  'ground',
  'tenderloin',
  'brown',
  'jasmine',
  'basmati',
  'black',
  'kidney',
  'cannellini',
  'chickpea',
  'lentil',
  'sweet',
  'red',
  'yellow',
]);

function singularizeToken(word: string): string {
  if (word.endsWith('ies') && word.length > 4) return word.slice(0, -3) + 'y';
  if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('es') && /(sh|ch|x|z|s)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us') && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

const NOISE_WORDS = new Set([
  'fresh',
  'dried',
  'canned',
  'boneless',
  'skinless',
  'trimmed',
  'low',
  'sodium',
  'extra',
  'virgin',
  'pure',
  'natural',
  'shelled',
  'shredded',
  'whole',
  'large',
  'medium',
  'small',
  'lean',
  'nonfat',
  'light',
  'crushed',
  'diced',
  'sliced',
  'frozen',
  'roasted',
  'toasted',
  'pearled',
  'tuscan',
  'english',
  'medjool',
]);

export function normalizeIngredientTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/93%/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(singularizeToken)
    .filter((w) => !NOISE_WORDS.has(w));
}

export interface PantryIndex {
  byRaw: Map<string, PantryItem>;
  byKey: Map<string, PantryItem>;
}

const canonicalKeyCache = new Map<string, string>();

export function getCanonicalIngredientKey(name: string): string {
  const raw = name.toLowerCase().trim();
  const hit = canonicalKeyCache.get(raw);
  if (hit !== undefined) return hit;

  const toks = normalizeIngredientTokens(raw);
  const forms = toks.filter((t) => FORM_TOKENS.has(t)).sort().join(',');
  const base = [...new Set(toks)].sort().join(' ');
  const key = `${forms}|${base}`;
  canonicalKeyCache.set(raw, key);
  return key;
}

export function buildPantryIndex(pantry: PantryItem[]): PantryIndex {
  const byRaw = new Map<string, PantryItem>();
  const byKey = new Map<string, PantryItem>();
  for (const item of pantry) {
    const raw = item.ingredient.toLowerCase().trim();
    byRaw.set(raw, item);
    const key = getCanonicalIngredientKey(raw);
    if (!byKey.has(key) || item.inPantry) {
      byKey.set(key, item);
    }
  }
  return { byRaw, byKey };
}

export function findPantryMatch(ingredientName: string, index: PantryIndex): PantryItem | undefined {
  const raw = ingredientName.toLowerCase().trim();
  const direct = index.byRaw.get(raw);
  if (direct) return direct;
  return index.byKey.get(getCanonicalIngredientKey(raw));
}

export function ingredientMatchesPantry(ingredientName: string, pantryItemName: string): boolean {
  const rawA = ingredientName.toLowerCase().trim();
  const rawB = pantryItemName.toLowerCase().trim();
  if (rawA === rawB) return true;
  return getCanonicalIngredientKey(rawA) === getCanonicalIngredientKey(rawB);
}

export function formatAmount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  const rounded = Math.round(value * 100) / 100;
  const whole = Math.floor(rounded);
  const frac = rounded - whole;

  const fracMap: Array<[number, string]> = [
    [0.125, '⅛'],
    [0.25, '¼'],
    [0.33, '⅓'],
    [0.5, '½'],
    [0.67, '⅔'],
    [0.75, '¾'],
  ];

  for (const [target, glyph] of fracMap) {
    if (Math.abs(frac - target) < 0.04) {
      return whole > 0 ? `${whole} ${glyph}` : glyph;
    }
  }

  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
}

export function formatScaledQuantity(amount: number, unit: string, scale: number): string {
  const scaled = amount * scale;
  const numStr = formatAmount(scaled);
  if (!unit) return numStr;
  return `${numStr} ${unit}`.trim();
}

function normalizeUnit(unit: string): string {
  const u = (unit || '').toLowerCase().trim();
  const map: Record<string, string> = {
    lb: 'lbs',
    pound: 'lbs',
    pounds: 'lbs',
    cup: 'cups',
    clove: 'cloves',
    stalk: 'stalks',
    can: '15 oz can',
    cans: '15 oz can',
    '15 oz cans': '15 oz can',
    pint: 'pint',
    pints: 'pint',
    bunch: 'bunch',
    bunches: 'bunch',
    head: 'head',
    heads: 'head',
    pita: 'pitas',
    tortilla: 'tortillas',
    wrap: 'wraps',
    'large wraps': 'wraps',
  };
  return map[u] || u;
}

/**
 * Converts raw recipe measurements into natural grocery-store buying packages for the Shop tab
 * (e.g., "1 ½ cups fresh basil" -> "1 pack", "1 tbsp fresh ginger" -> "1 small piece",
 * "4 cloves garlic" -> "1 head", "5 oz + 3 cups baby spinach" -> "1–2 clamshells").
 */
function formatGroceryPackage(
  ingredientName: string,
  unitTotals: Map<string, number>
): { displayQuantity: string; cartQuantity: number } {
  const lower = ingredientName.toLowerCase();

  // Helper to estimate total volume/count
  const cups = unitTotals.get('cups') || 0;
  const oz = unitTotals.get('oz') || 0;
  const tbsp = unitTotals.get('tbsp') || 0;
  const stalks = unitTotals.get('stalks') || 0;
  const cloves = unitTotals.get('cloves') || 0;
  const bunch = unitTotals.get('bunch') || 0;

  // Fresh basil -> sold in clamshell packs
  if (/\bbasil\b/.test(lower) && (cups > 0 || tbsp > 0)) {
    const packs = Math.max(1, Math.ceil((cups + tbsp / 16) / 1.75));
    return { displayQuantity: packs === 1 ? '1 pack' : `${packs} packs`, cartQuantity: packs };
  }

  // Fresh cilantro, parsley, dill, rosemary -> sold by the bunch / pack
  if (/\b(cilantro|parsley|dill)\b/.test(lower) && (cups > 0 || tbsp > 0 || bunch > 0)) {
    const bunches = Math.max(1, Math.ceil(bunch + (cups + tbsp / 16) / 1.5));
    return { displayQuantity: bunches === 1 ? '1 bunch' : `${bunches} bunches`, cartQuantity: bunches };
  }
  if (/\brosemary\b/.test(lower) && (tbsp > 0 || cups > 0)) {
    return { displayQuantity: '1 pack', cartQuantity: 1 };
  }

  // Green onions -> sold by the bunch (~6-8 stalks per bunch)
  if (/\bgreen onions?\b|\bscallions?\b/.test(lower) && stalks > 0) {
    const bunches = Math.max(1, Math.ceil(stalks / 7));
    return { displayQuantity: bunches === 1 ? '1 bunch' : `${bunches} bunches`, cartQuantity: bunches };
  }

  // Baby spinach -> 5 oz clamshell (~5 cups packed)
  if (/\bspinach\b/.test(lower) && (oz > 0 || cups > 0)) {
    const equivOz = oz + cups * 1.1;
    const clamshells = Math.max(1, Math.ceil(equivOz / 5.5));
    return {
      displayQuantity: clamshells === 1 ? '1 clamshell (5 oz)' : `${clamshells} clamshells (5 oz)`,
      cartQuantity: clamshells,
    };
  }

  // Kale -> sold by the bunch
  if (/\bkale\b/.test(lower) && (cups > 0 || bunch > 0)) {
    const bunches = Math.max(1, Math.ceil(bunch + cups / 6));
    return { displayQuantity: bunches === 1 ? '1 bunch' : `${bunches} bunches`, cartQuantity: bunches };
  }

  // Fresh ginger -> sold by the piece/knob
  if (/\bginger\b/.test(lower) && (tbsp > 0 || oz > 0)) {
    return { displayQuantity: '1 small piece', cartQuantity: 1 };
  }

  // Garlic -> sold by the head (~10 cloves/head)
  if (/\bgarlic\b/.test(lower) && !/powder/.test(lower) && cloves > 0) {
    const heads = Math.max(1, Math.ceil(cloves / 10));
    return { displayQuantity: heads === 1 ? '1 head' : `${heads} heads`, cartQuantity: heads };
  }

  // Sugar snap peas -> 8 oz bag
  if (/\bsnap peas\b/.test(lower) && oz > 0) {
    const bags = Math.max(1, Math.ceil(oz / 8));
    return { displayQuantity: bags === 1 ? '1 bag (8 oz)' : `${bags} bags (8 oz)`, cartQuantity: bags };
  }

  // Shredded carrots -> 10 oz bag (~2.5 cups)
  if (/\bshredded carrots?\b/.test(lower) && cups > 0) {
    const bags = Math.max(1, Math.ceil(cups / 2.5));
    return { displayQuantity: bags === 1 ? '1 bag' : `${bags} bags`, cartQuantity: bags };
  }

  // Default: clean consolidated units
  const parts: string[] = [];
  let cartQty = 1;
  for (const [unit, total] of unitTotals.entries()) {
    if (unit === '15 oz can') {
      const cans = Math.max(1, Math.ceil(total));
      parts.push(cans === 1 ? '1 can (15 oz)' : `${cans} cans (15 oz)`);
      cartQty = Math.max(cartQty, cans);
    } else if (unit === 'whole' || unit === 'medium' || unit === 'large') {
      const count = Math.max(1, Math.ceil(total));
      parts.push(`${count} ${unit}`);
      cartQty = Math.max(cartQty, 1);
    } else if (unit === 'pint') {
      const pints = Math.max(1, Math.ceil(total));
      parts.push(pints === 1 ? '1 pint' : `${pints} pints`);
      cartQty = Math.max(cartQty, pints);
    } else if (unit === 'lbs') {
      parts.push(`${formatAmount(total)} lbs`);
      cartQty = Math.max(cartQty, Math.ceil(total / 1.5));
    } else {
      parts.push(unit ? `${formatAmount(total)} ${unit}` : formatAmount(total));
      if (['bag', 'box', 'pack', 'bunch', 'head'].includes(unit)) {
        cartQty = Math.max(cartQty, Math.ceil(total));
      }
    }
  }

  return {
    displayQuantity: parts.join(' + ') || '1',
    cartQuantity: Math.min(Math.max(1, cartQty), 6),
  };
}

interface AggBucket {
  name: string;
  category: string;
  unitTotals: Map<string, number>;
  usedIn: Set<string>;
}

export function buildConsolidatedShoppingList(
  weeklyPlan: WeeklySlot[],
  recipes: Recipe[],
  pantry: PantryItem[],
  extras: ExtraShoppingItem[],
  pantryOverrides: Record<string, boolean>
): {
  toBuy: ConsolidatedShoppingItem[];
  inPantry: ConsolidatedShoppingItem[];
} {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));
  const pantryIndex = buildPantryIndex(pantry);
  const buckets = new Map<string, AggBucket>();
  const bucketByCanonical = new Map<string, string>();

  for (const slot of weeklyPlan) {
    if (slot.status === 'Skipped') continue;
    const baseRecipe = recipeMap.get(slot.recipeId);
    if (!baseRecipe) continue;
    const recipe = applyProteinSwapToRecipe(baseRecipe, slot.proteinOverride);

    const scale = (slot.servings || recipe.servings || 4) / (recipe.servings || 4);

    for (const ing of recipe.ingredients) {
      const key = ing.name.toLowerCase().trim();
      const canonical = getCanonicalIngredientKey(key);
      const matchedKey = bucketByCanonical.get(canonical) || key;

      if (!buckets.has(matchedKey)) {
        bucketByCanonical.set(canonical, matchedKey);
        buckets.set(matchedKey, {
          name: ing.name,
          category: ing.category || 'Produce',
          unitTotals: new Map(),
          usedIn: new Set(),
        });
      }

      const bucket = buckets.get(matchedKey)!;
      const unitKey = normalizeUnit(ing.unit);
      bucket.unitTotals.set(unitKey, (bucket.unitTotals.get(unitKey) || 0) + ing.amount * scale);
      bucket.usedIn.add(recipe.id);
    }
  }

  const toBuy: ConsolidatedShoppingItem[] = [];
  const inPantry: ConsolidatedShoppingItem[] = [];

  for (const [key, bucket] of buckets.entries()) {
    const pantryMatch = findPantryMatch(bucket.name, pantryIndex);
    const isInPantry = pantryMatch ? pantryMatch.inPantry : false;
    const overriddenToBuy = Boolean(pantryOverrides[key]);

    const { displayQuantity, cartQuantity } = formatGroceryPackage(bucket.name, bucket.unitTotals);

    const item: ConsolidatedShoppingItem = {
      key,
      name: bucket.name,
      category: bucket.category,
      displayQuantity,
      cartQuantity,
      usedIn: Array.from(bucket.usedIn),
      inPantry: isInPantry,
      overriddenToBuy,
      pantryItemId: pantryMatch?.id,
      preferredAsin: pantryMatch?.preferredAsin || '',
      preferredUrl: pantryMatch?.preferredUrl || '',
      storefront: pantryMatch?.storefront || '',
    };

    if (isInPantry && !overriddenToBuy) {
      inPantry.push(item);
    } else {
      toBuy.push(item);
    }
  }

  for (const extra of extras) {
    const pantryMatch = findPantryMatch(extra.name, pantryIndex);
    toBuy.push({
      key: `extra:${extra.id}`,
      name: extra.name,
      category: extra.category || 'Household & Extras',
      displayQuantity: extra.quantity || '1',
      cartQuantity: 1,
      usedIn: ['Extra'],
      inPantry: false,
      overriddenToBuy: false,
      pantryItemId: pantryMatch?.id,
      preferredAsin: pantryMatch?.preferredAsin || '',
      preferredUrl: pantryMatch?.preferredUrl || '',
      storefront: pantryMatch?.storefront || '',
      isExtra: true,
      extraId: extra.id,
    });
  }

  const sortByAisle = (a: ConsolidatedShoppingItem, b: ConsolidatedShoppingItem) => {
    const idxA = AISLE_ORDER.indexOf(a.category);
    const idxB = AISLE_ORDER.indexOf(b.category);
    const rankA = idxA === -1 ? 99 : idxA;
    const rankB = idxB === -1 ? 99 : idxB;
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name);
  };

  toBuy.sort(sortByAisle);
  inPantry.sort(sortByAisle);

  return { toBuy, inPantry };
}

export function groupByCategory<T extends { category: string }>(items: T[]): Array<{ category: string; items: T[] }> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const cat = item.category || 'Other';
    if (!map.has(cat)) map.set(cat, []);
    map.get(cat)!.push(item);
  }
  return Array.from(map.entries())
    .sort((a, b) => {
      const idxA = AISLE_ORDER.indexOf(a[0]);
      const idxB = AISLE_ORDER.indexOf(b[0]);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    })
    .map(([category, groupItems]) => ({ category, items: groupItems }));
}

export function getRecipePantryMatch(
  recipe: Recipe,
  pantryOrIndex: PantryItem[] | PantryIndex
): { haveCount: number; buyCount: number; totalCount: number } {
  const index = Array.isArray(pantryOrIndex) ? buildPantryIndex(pantryOrIndex) : pantryOrIndex;
  let haveCount = 0;
  let buyCount = 0;
  for (const ing of recipe.ingredients) {
    const match = findPantryMatch(ing.name, index);
    if (match?.inPantry) {
      haveCount += 1;
    } else {
      buyCount += 1;
    }
  }
  return { haveCount, buyCount, totalCount: recipe.ingredients.length };
}

/**
 * Identifies extra heart-healthy / ultra-high-fiber / clean veggie-and-legume-forward recipes
 * (plant-based, beans/lentils/chickpeas, leafy greens, cruciferous veggies, farro, sweet potato,
 * delicata squash — excluding sweet glazes, breading, or heavier comfort sauces).
 */
export function isComfortRecipe(recipe: Recipe): boolean {
  const notes = (recipe.dietaryNotes || '').toLowerCase();
  return notes.includes('comfort') || notes.includes('indulgent') || notes.includes('not healthy');
}

export function isExtraHealthyRecipe(recipe: Recipe): boolean {
  const title = (recipe.title || '').toLowerCase();
  const notes = (recipe.dietaryNotes || '').toLowerCase();
  const ingText = recipe.ingredients.map((i) => i.name.toLowerCase()).join(' ');

  if (isComfortRecipe(recipe)) return false;

  // Exclude sweeter glazes, breaded/crispy, creamy pan sauces, or refined rice-cake/noodle comfort dishes
  if (
    /hot honey|hoisin|maple|fig|firecracker|bulgogi|banh mi|creamy|pesto|tteokbokki|rice cakes|udon|wraps|fajitas|street cart|peruvian/.test(
      title
    )
  ) {
    return false;
  }

  if (notes.includes('plant-based')) return true;

  const hasLegumeOrWholeGrain =
    /\b(cannellini|white bean|black bean|kidney bean|chickpea|lentil|dal|farro|tofu|edamame|sweet potato|delicata squash)\b/.test(
      `${title} ${ingText}`
    );
  const hasPowerVeggie =
    /\b(spinach|kale|broccoli|cauliflower|brussels sprouts|snap peas|cherry tomatoes)\b/.test(
      `${title} ${ingText}`
    );

  return hasLegumeOrWholeGrain || hasPowerVeggie;
}

export function isVegetarianRecipe(recipe: Recipe): boolean {
  const notes = (recipe.dietaryNotes || '').toLowerCase();
  if (notes.includes('plant-based') || notes.includes('vegetarian')) return true;
  const full = `${recipe.title} ${recipe.ingredients.map((i) => i.name).join(' ')}`.toLowerCase();
  const hasMeat = /\b(chicken|turkey|pork|beef|steak|sausage|bacon|ham|meatball|lamb)\b/.test(full);
  return !hasMeat;
}

export function isKidFriendlyRecipe(recipe: Recipe): boolean {
  const notes = (recipe.dietaryNotes || '').toLowerCase();
  if (notes.includes('kid-friendly') || notes.includes('kid friendly')) return true;
  const title = (recipe.title || '').toLowerCase();
  if (/spicy|harissa|tandoori|curry|dal|shawarma|za'?atar|banh mi|tteokbokki|bulgogi|firecracker|peruvian/.test(title)) {
    return false;
  }
  return /tenders|ziti|quesadilla|teriyaki|mac|marinara|pasta|spaghetti|fajita|taco|meatball|shepherd|hot honey|crispy baked chicken/.test(
    title
  );
}

export interface ProteinSwapOption {
  label: string;
  ingredientName: string;
  unit?: string;
}

/**
 * Returns swappable lean protein options for recipes where swapping makes culinary sense
 * (e.g., pork in Tteokbokki, or chicken/turkey bowls & stir-fries).
 * Returns null for dishes where the protein is the defining centerpiece (like Pork Tenderloin) or vegetarian dishes.
 */
export function getProteinSwapOptions(recipe: Recipe): {
  defaultProtein: string;
  options: ProteinSwapOption[];
} | null {
  const title = recipe.title.toLowerCase();
  // Don't force swaps on dishes where pork tenderloin is the defining feature, or vegetarian dishes
  if (/pork tenderloin/.test(title) || isVegetarianRecipe(recipe)) {
    return null;
  }

  const proteinIng = recipe.ingredients.find((i) => i.category === 'Protein');
  if (!proteinIng) return null;

  const pName = proteinIng.name.toLowerCase();

  // Korean-Style Lean Pork & Rice Cakes (Tteokbokki) — easily swaps to chicken, turkey, or tofu!
  if (/pork/.test(pName)) {
    return {
      defaultProtein: proteinIng.name,
      options: [
        { label: 'Lean Pork (Default)', ingredientName: proteinIng.name },
        { label: 'Chicken Breast', ingredientName: 'Boneless skinless chicken breast' },
        { label: '93% Lean Turkey', ingredientName: '93% lean ground turkey' },
        { label: 'Crispy Tofu (Veg)', ingredientName: 'Extra-firm tofu' },
      ],
    };
  }

  // Ground turkey / ground chicken dishes
  if (/ground turkey|ground chicken/.test(pName)) {
    return {
      defaultProtein: proteinIng.name,
      options: [
        { label: /chicken/.test(pName) ? 'Ground Chicken (Default)' : '93% Turkey (Default)', ingredientName: proteinIng.name },
        { label: /chicken/.test(pName) ? '93% Lean Turkey' : 'Lean Ground Chicken', ingredientName: /chicken/.test(pName) ? '93% lean ground turkey' : '93% lean ground chicken' },
        { label: 'Chicken Breast', ingredientName: 'Boneless skinless chicken breast' },
        { label: 'Crispy Tofu (Veg)', ingredientName: 'Extra-firm tofu' },
      ],
    };
  }

  // Chicken breast / thighs dishes
  if (/chicken/.test(pName)) {
    return {
      defaultProtein: proteinIng.name,
      options: [
        { label: 'Chicken (Default)', ingredientName: proteinIng.name },
        { label: '93% Lean Turkey', ingredientName: '93% lean ground turkey' },
        { label: 'Crispy Tofu (Veg)', ingredientName: 'Extra-firm tofu' },
      ],
    };
  }

  return null;
}

export function applyProteinSwapToRecipe(recipe: Recipe, overrideProtein?: string): Recipe {
  if (!overrideProtein) return recipe;
  const proteinIdx = recipe.ingredients.findIndex((i) => i.category === 'Protein');
  if (proteinIdx === -1) return recipe;
  if (recipe.ingredients[proteinIdx].name === overrideProtein) return recipe;

  const nextIngredients = recipe.ingredients.map((ing, idx) =>
    idx === proteinIdx ? { ...ing, name: overrideProtein } : ing
  );
  return {
    ...recipe,
    ingredients: nextIngredients,
  };
}

/**
 * Clean, useful 1-line subtitle for meal cards: cooking method (stripped of kit-brand notes)
 * plus the 3–4 main ingredients so you know at a glance what's in it and how many pans it takes.
 */
export function formatMealUtilityLine(recipe: Recipe): string {
  const cleanMethod = (recipe.cookingStyle || '').split('·')[0].trim();
  const highlights = recipe.ingredients
    .slice(0, 4)
    .map((i) =>
      i.name
        .replace(/\b(boneless skinless|93% lean|canned|fresh|extra[- ]firm|whole wheat|low-sodium)\b/gi, '')
        .replace(/\([^)]*\)/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter(Boolean)
    .slice(0, 3);

  if (cleanMethod && highlights.length > 0) {
    return `${cleanMethod} · ${highlights.join(', ')}`;
  }
  return highlights.join(', ') || cleanMethod;
}
