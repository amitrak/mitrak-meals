import { useState } from 'react';
import { Check, ExternalLink, Link2, Sparkles, X } from 'lucide-react';
import type { Storefront } from '../types';
import {
  STOREFRONT_META,
  buildFilteredSearchUrl,
  extractAsinFromInput,
} from '../lib/amazon';

interface SaveAsinModalProps {
  ingredientName: string;
  category: string;
  initialAsin?: string;
  initialUrl?: string;
  defaultStorefront: Storefront;
  onSave: (payload: {
    preferredAsin: string;
    preferredUrl: string;
    storefront: Storefront;
  }) => Promise<void>;
  onClose: () => void;
}

export function SaveAsinModal({
  ingredientName,
  category,
  initialAsin = '',
  initialUrl = '',
  defaultStorefront,
  onSave,
  onClose,
}: SaveAsinModalProps) {
  const [inputVal, setInputVal] = useState(initialUrl || initialAsin);
  const [storefront, setStorefront] = useState<Storefront>(defaultStorefront);
  const [saving, setSaving] = useState(false);

  const parsed = extractAsinFromInput(inputVal);
  const searchUrl = buildFilteredSearchUrl(ingredientName, storefront);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        preferredAsin: parsed.asin,
        preferredUrl: parsed.url,
        storefront,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Preferred Product Memory
            </div>
            <div className="serif" style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              {ingredientName}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px' }}>
          <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            Save your go-to in-stock Amazon product once. Next week, Hearth links straight to this exact product and includes it in the one-tap <strong>Add Saved Items to Amazon Cart</strong> button.
          </p>

          <a
            href={searchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-full"
            style={{ marginBottom: 14 }}
          >
            <ExternalLink size={15} />
            1. Find in-stock on {STOREFRONT_META[storefront].label}
          </a>

          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 6 }}>
            2. Paste Amazon Product Link or ASIN
          </label>
          <div className="input-with-icon" style={{ marginBottom: 10 }}>
            <Link2 size={16} />
            <input
              className="input"
              placeholder="https://www.amazon.com/dp/B07... or B07..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
          </div>

          {parsed.asin ? (
            <div
              style={{
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                padding: '9px 12px',
                borderRadius: 10,
                fontSize: '0.8rem',
                fontWeight: 600,
                marginBottom: 14,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={14} />
              Detected ASIN: <code>{parsed.asin}</code> (eligible for 1-tap Cart!)
            </div>
          ) : parsed.url ? (
            <div
              style={{
                background: 'var(--amber-bg)',
                color: 'var(--amber-text)',
                padding: '9px 12px',
                borderRadius: 10,
                fontSize: '0.78rem',
                marginBottom: 14,
              }}
            >
              Direct URL saved. Paste a full <code>amazon.com/dp/...</code> URL or 10-char ASIN to enable multi-item Cart Add.
            </div>
          ) : null}

          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 6 }}>
            Storefront
          </label>
          <div className="segmented three" style={{ marginBottom: 16 }}>
            {(['amazon_grocery', 'amazon_fresh', 'whole_foods'] as Storefront[]).map((sf) => (
              <button
                key={sf}
                type="button"
                className={storefront === sf ? 'active' : ''}
                onClick={() => setStorefront(sf)}
              >
                {STOREFRONT_META[sf].shortLabel}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {(initialAsin || initialUrl) && (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  await onSave({ preferredAsin: '', preferredUrl: '', storefront });
                  setSaving(false);
                  onClose();
                }}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={saving || (!parsed.asin && !parsed.url)}
              onClick={handleSave}
            >
              <Check size={16} />
              {saving ? 'Saving to Sheet...' : 'Save to Google Sheet'}
            </button>
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 8, textAlign: 'center' }}>
            Category: {category} · Syncs to Pantry tab (Preferred_ASIN &amp; Preferred_URL)
          </div>
        </div>
      </div>
    </div>
  );
}
