import type { Storefront } from '../types';

export const STOREFRONT_META: Record<
  Storefront,
  { label: string; shortLabel: string; description: string; badgeColor: string }
> = {
  amazon_grocery: {
    label: 'Amazon Grocery',
    shortLabel: 'Grocery',
    description: 'Prime-eligible & in-stock Amazon Grocery delivery (default)',
    badgeColor: '#1B4332',
  },
  amazon_fresh: {
    label: 'Amazon Fresh',
    shortLabel: 'Fresh',
    description: 'Scoped to your local Amazon Fresh delivery catalog',
    badgeColor: '#2D6A4F',
  },
  whole_foods: {
    label: 'Whole Foods Market',
    shortLabel: 'Whole Foods',
    description: 'Scoped to Whole Foods Market on Amazon delivery',
    badgeColor: '#00674B',
  },
};

/**
 * Extracts a 10-character Amazon ASIN from a raw ASIN or any Amazon product/share URL.
 */
export function extractAsinFromInput(raw: string): { asin: string; url: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { asin: '', url: '' };

  // Direct 10-character ASIN (alphanumeric, typically starts with B0 or digits)
  if (/^[A-Z0-9]{10}$/i.test(trimmed)) {
    const asin = trimmed.toUpperCase();
    return { asin, url: `https://www.amazon.com/dp/${asin}` };
  }

  // Match common Amazon URL patterns: /dp/ASIN, /gp/product/ASIN, /gp/aw/d/ASIN, /product/ASIN
  const patterns = [
    /\/dp\/([A-Z0-9]{10})/i,
    /\/gp\/product\/([A-Z0-9]{10})/i,
    /\/gp\/aw\/d\/([A-Z0-9]{10})/i,
    /\/product\/([A-Z0-9]{10})/i,
    /[?&]asin=([A-Z0-9]{10})/i,
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) {
      const asin = match[1].toUpperCase();
      return {
        asin,
        url: trimmed.startsWith('http') ? trimmed : `https://www.amazon.com/dp/${asin}`,
      };
    }
  }

  // Fallback: valid URL without detectable ASIN (e.g. shortened a.co link)
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return { asin: '', url: trimmed };
  }

  return { asin: '', url: '' };
}

/**
 * Tier 1: Direct product link when Preferred_ASIN or Preferred_URL is saved.
 */
export function buildPreferredProductUrl(asin?: string, preferredUrl?: string): string | null {
  if (asin && /^[A-Z0-9]{10}$/i.test(asin.trim())) {
    return `https://www.amazon.com/dp/${asin.trim().toUpperCase()}`;
  }
  if (preferredUrl && preferredUrl.trim().startsWith('http')) {
    return preferredUrl.trim();
  }
  return null;
}

/**
 * Tier 2: Filtered, in-stock storefront search fallback URL.
 */
export function buildFilteredSearchUrl(ingredientName: string, storefront: Storefront): string {
  const q = encodeURIComponent(ingredientName.trim());

  switch (storefront) {
    case 'amazon_fresh':
      return `https://www.amazon.com/s?k=${q}&i=amazonfresh&almBrandId=QW1hem9uIEZyZXNo&rh=p_n_availability%3A2661600011`;
    case 'whole_foods':
      return `https://www.amazon.com/s?k=${q}&i=wholefoods&almBrandId=VUZHIFdob2xlIEZvb2Rz&rh=p_n_availability%3A2661600011`;
    case 'amazon_grocery':
    default:
      // Prime-eligible (p_85:2470955011) + In-Stock (p_n_availability:2661600011) in Grocery department
      return `https://www.amazon.com/s?k=${q}&i=grocery&rh=p_85%3A2470955011%2Cp_n_availability%3A2661600011`;
  }
}

/**
 * Tier 1 Multi-ASIN Cart URL for one-tap bulk add to Amazon Cart.
 * https://www.amazon.com/gp/aws/cart/add.html?ASIN.1=...&Quantity.1=...
 */
export function buildMultiAsinCartUrl(items: Array<{ asin: string; quantity: number }>): string | null {
  const valid = items.filter((item) => /^[A-Z0-9]{10}$/i.test(item.asin.trim()));
  if (valid.length === 0) return null;

  const params = new URLSearchParams();
  valid.forEach((item, index) => {
    const idx = index + 1;
    params.set(`ASIN.${idx}`, item.asin.trim().toUpperCase());
    params.set(`Quantity.${idx}`, String(Math.max(1, Math.round(item.quantity || 1))));
  });

  return `https://www.amazon.com/gp/aws/cart/add.html?${params.toString()}`;
}
