interface WorkerFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface Env {
  ASSETS: WorkerFetcher;
  APPS_SCRIPT_URL?: string;
}

const CACHE_KEY_PATH = '/__edge_cache/state_v3.json';
const FRESH_TTL_MS = 60_000; // Revalidate in background if older than 60s (writes refresh immediately)

function compactStatePayload(rawText: string): string {
  const parsed = JSON.parse(rawText);
  if (Array.isArray(parsed.recipes)) {
    parsed.recipes = parsed.recipes.map((r: Record<string, unknown>) => {
      const { rowNumber: _rn, ...rest } = r;
      return rest;
    });
  }
  if (Array.isArray(parsed.pantry)) {
    parsed.pantry = parsed.pantry.map((p: Record<string, unknown>) => {
      const { rowNumber: _rn, ...rest } = p;
      if (!rest.preferredAsin) delete rest.preferredAsin;
      if (!rest.preferredUrl) delete rest.preferredUrl;
      if (!rest.storefront) delete rest.storefront;
      return rest;
    });
  }
  if (Array.isArray(parsed.weeklyPlan)) {
    parsed.weeklyPlan = parsed.weeklyPlan.map((w: Record<string, unknown>) => {
      const { rowNumber: _rn, ...rest } = w;
      return rest;
    });
  }
  return JSON.stringify(parsed);
}

async function fetchUpstreamState(appsScriptUrl: string): Promise<string> {
  const res = await fetch(appsScriptUrl, {
    method: 'GET',
    redirect: 'follow',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Apps Script returned ${res.status}`);
  }
  const text = await res.text();
  return compactStatePayload(text);
}

function buildStateResponse(body: string, cacheStatus: string, cachedAt: number): Response {
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=10, stale-while-revalidate=300',
      'X-Edge-Cache': cacheStatus,
      'X-Cached-At': String(cachedAt),
      'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
    },
  });
}

async function writeEdgeCache(cache: Cache, cacheKeyUrl: string, body: string): Promise<number> {
  const now = Date.now();
  const toStore = new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // Keep in Cloudflare PoP cache for 24h; we manage freshness via X-Cached-At + SWR
      'Cache-Control': 'public, max-age=86400',
      'X-Cached-At': String(now),
    },
  });
  await cache.put(new Request(cacheKeyUrl), toStore);
  return now;
}

export default {
  async fetch(request: Request, env: Env, ctx: WorkerExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const appsScriptUrl = env.APPS_SCRIPT_URL || '';
    const cacheKeyUrl = `${url.origin}${CACHE_KEY_PATH}`;
    const cache = (caches as unknown as { default: Cache }).default;

    // 1. Fast Edge-Cached GET /api/state (Stale-While-Revalidate)
    if (url.pathname === '/api/state' && request.method === 'GET') {
      if (!appsScriptUrl) {
        return new Response(JSON.stringify({ error: 'APPS_SCRIPT_URL not configured (running in Demo/Local Mode)' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
      const forceRefresh = url.searchParams.get('fresh') === '1';

      if (!forceRefresh) {
        const cached = await cache.match(new Request(cacheKeyUrl));
        if (cached) {
          const cachedAt = Number(cached.headers.get('X-Cached-At') || '0');
          const ageMs = Date.now() - cachedAt;
          const body = await cached.text();

          if (ageMs > FRESH_TTL_MS) {
            ctx.waitUntil(
              fetchUpstreamState(appsScriptUrl)
                .then((fresh) => writeEdgeCache(cache, cacheKeyUrl, fresh))
                .catch(() => {})
            );
          }
          return buildStateResponse(body, ageMs > FRESH_TTL_MS ? 'STALE-REVALIDATING' : 'HIT', cachedAt);
        }
      }

      try {
        const fresh = await fetchUpstreamState(appsScriptUrl);
        const now = await writeEdgeCache(cache, cacheKeyUrl, fresh);
        return buildStateResponse(fresh, forceRefresh ? 'REFRESHED' : 'MISS', now);
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : 'Upstream sync failed' }),
          { status: 502, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2. Write Proxy POST /api/mutate -> Apps Script + immediate edge cache refresh
    if (url.pathname === '/api/mutate' && request.method === 'POST') {
      if (!appsScriptUrl) {
        return new Response(JSON.stringify({ error: 'APPS_SCRIPT_URL not configured' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
        });
      }
      try {
        const payload = await request.text();
        const upstream = await fetch(appsScriptUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: payload,
        });
        const resultText = await upstream.text();

        // Refresh edge cache in background so subsequent reads are instantly fresh
        ctx.waitUntil(
          fetchUpstreamState(appsScriptUrl)
            .then((fresh) => writeEdgeCache(cache, cacheKeyUrl, fresh))
            .catch(() => {})
        );

        return new Response(resultText, {
          status: upstream.status,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow, noarchive, nosnippet',
          },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err instanceof Error ? err.message : 'Mutation failed' }),
          { status: 502, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // 3. Static Assets (PWA shell, JS/CSS chunks, WebP images)
    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet');
    headers.set('Referrer-Policy', 'no-referrer');

    if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/images/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    }

    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },
};
