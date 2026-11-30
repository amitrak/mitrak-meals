import type { PantryItem, Recipe, Storefront, WeeklySlot } from '../types';

export interface RemoteStatePayload {
  spreadsheetId: string;
  recipes: Recipe[];
  pantry: PantryItem[];
  weeklyPlan: WeeklySlot[];
}

export const DEFAULT_SPREADSHEET_ID = import.meta.env.VITE_SPREADSHEET_ID || '';
export const DEFAULT_APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL || '';

function shouldUseEdgeProxy(appsScriptUrl?: string): boolean {
  // Use the same-origin Cloudflare Edge SWR proxy (/api/state, /api/mutate)
  // in production when running against the configured default Apps Script URL.
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return false;
  if (!DEFAULT_APPS_SCRIPT_URL) return false;
  return !appsScriptUrl || appsScriptUrl.trim() === DEFAULT_APPS_SCRIPT_URL;
}

export async function fetchSheetState(
  appsScriptUrl?: string,
  forceFresh = false
): Promise<{
  data: RemoteStatePayload;
  mode: 'apps-script' | 'local-api';
}> {
  if (shouldUseEdgeProxy(appsScriptUrl)) {
    if (!forceFresh && typeof window !== 'undefined') {
      const w = window as unknown as { __INITIAL_STATE_PROMISE__?: Promise<RemoteStatePayload & { error?: string } | null> };
      if (w.__INITIAL_STATE_PROMISE__) {
        const prefetched = await w.__INITIAL_STATE_PROMISE__;
        w.__INITIAL_STATE_PROMISE__ = undefined;
        if (prefetched && !prefetched.error) {
          return { data: prefetched, mode: 'apps-script' };
        }
      }
    }
    const res = await fetch(forceFresh ? '/api/state?fresh=1' : '/api/state', { method: 'GET' });
    if (res.ok) {
      const data = await res.json();
      if (!data.error) return { data, mode: 'apps-script' };
    }
  }

  if (appsScriptUrl && appsScriptUrl.trim().startsWith('http')) {
    const res = await fetch(appsScriptUrl.trim(), { method: 'GET' });
    if (!res.ok) throw new Error(`Apps Script error (${res.status})`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return { data, mode: 'apps-script' };
  }

  const res = await fetch('/api/state');
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `API error (${res.status})`);
  }
  const data = await res.json();
  return { data, mode: 'local-api' };
}

async function postMutation(body: Record<string, unknown>, appsScriptUrl?: string): Promise<any> {
  if (shouldUseEdgeProxy(appsScriptUrl)) {
    const res = await fetch('/api/mutate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Edge sync failed (${res.status})`);
    return res.json().catch(() => ({ ok: true }));
  }

  if (appsScriptUrl && appsScriptUrl.trim().startsWith('http')) {
    const res = await fetch(appsScriptUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Apps Script failed (${res.status})`);
    return res.json().catch(() => ({ ok: true }));
  }

  return null;
}

export async function syncPantryToggle(
  id: string,
  inPantry: boolean,
  appsScriptUrl?: string
): Promise<void> {
  const edgeRes = await postMutation({ action: 'togglePantry', id, inPantry }, appsScriptUrl);
  if (edgeRes) return;

  const res = await fetch('/api/pantry/toggle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, inPantry }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to sync pantry toggle');
  }
}

export async function syncPreferredProduct(
  payload: {
    id?: string;
    ingredient: string;
    category?: string;
    typicalUnit?: string;
    preferredAsin: string;
    preferredUrl: string;
    storefront: Storefront;
  },
  appsScriptUrl?: string
): Promise<{ id: string; created: boolean }> {
  const edgeRes = await postMutation({ action: 'savePreferredProduct', ...payload }, appsScriptUrl);
  if (edgeRes) {
    return { id: edgeRes.id || payload.id || '', created: Boolean(edgeRes.created) };
  }

  const res = await fetch('/api/pantry/preferred', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to save preferred product');
  }
  return res.json();
}

export async function syncWeeklyPlan(
  weeklyPlan: WeeklySlot[],
  shoppingRows: string[][],
  appsScriptUrl?: string
): Promise<void> {
  const edgeRes = await postMutation(
    { action: 'saveWeeklyPlan', weeklyPlan, shoppingRows },
    appsScriptUrl
  );
  if (edgeRes) return;

  const res = await fetch('/api/weekly-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weeklyPlan, shoppingRows }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to sync weekly plan');
  }
}

export async function syncAddRecipe(
  recipe: Omit<Recipe, 'id'>,
  appsScriptUrl?: string
): Promise<Recipe> {
  const edgeRes = await postMutation({ action: 'addRecipe', ...recipe }, appsScriptUrl);
  if (edgeRes) {
    return { ...recipe, id: edgeRes.id || `R${Date.now()}` };
  }

  const res = await fetch('/api/recipes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(recipe),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to add recipe');
  }
  const data = await res.json();
  return data.recipe;
}

export async function syncUpdateRecipeImage(
  id: string,
  imageUrl: string,
  appsScriptUrl?: string
): Promise<void> {
  const edgeRes = await postMutation({ action: 'updateRecipeImage', id, imageUrl }, appsScriptUrl);
  if (edgeRes) return;

  const res = await fetch('/api/recipes/update-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, imageUrl }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to update recipe photo');
  }
}
