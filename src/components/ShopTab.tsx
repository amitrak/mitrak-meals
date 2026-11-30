import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  MessageCircle,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type { ConsolidatedShoppingItem, Storefront } from '../types';
import {
  STOREFRONT_META,
  buildFilteredSearchUrl,
  buildMultiAsinCartUrl,
  buildPreferredProductUrl,
} from '../lib/amazon';
import { groupByCategory } from '../lib/shopping';
import { getIngredientTip } from '../lib/substitutes';
import { SMS_RECIPIENT_NAME, SMS_RECIPIENT_PHONE } from '../lib/config';

export type ShopScope = 'all' | 'first_half' | 'second_half';

const SMS_LABEL = SMS_RECIPIENT_NAME ? `Text ${SMS_RECIPIENT_NAME}` : 'Text List';

function buildSmsMessage(items: Array<{ name: string; displayQuantity: string }>): string {
  const greeting = SMS_RECIPIENT_NAME ? `Hey ${SMS_RECIPIENT_NAME} - ` : 'Hey! ';
  if (items.length === 0) {
    return `${greeting}would you mind picking up a few things next time you're at the store?`;
  }
  if (items.length === 1) {
    const it = items[0];
    const qty = it.displayQuantity && it.displayQuantity !== '1' ? ` (${it.displayQuantity})` : '';
    return `${greeting}would you mind picking up ${it.name}${qty} next time you're at the store?`;
  }
  const lines = items.map((it) => {
    const qty = it.displayQuantity && it.displayQuantity !== '1' ? ` (${it.displayQuantity})` : '';
    return `- ${it.name}${qty}`;
  });
  return `${greeting}would you mind picking up these next time you're at the store?\n${lines.join('\n')}`;
}

function buildSmsUrl(items: Array<{ name: string; displayQuantity: string }>): string {
  const body = buildSmsMessage(items);
  // `?&body=` works reliably on both iOS Messages (Safari/PWA) and Android Messages
  return `sms:${SMS_RECIPIENT_PHONE}?&body=${encodeURIComponent(body)}`;
}

interface ShopTabProps {
  toBuy: ConsolidatedShoppingItem[];
  inPantry: ConsolidatedShoppingItem[];
  checkedMap: Record<string, boolean>;
  storefront: Storefront;
  shopScope: ShopScope;
  dinnersPerWeek: number;
  scopedDinnerTitles: string[];
  onChangeShopScope: (scope: ShopScope) => void;
  onChangeStorefront: (sf: Storefront) => void;
  onToggleChecked: (key: string) => void;
  onOverridePantry: (key: string) => void;
  onAddExtra: (name: string, quantity: string) => void;
  onRemoveExtra: (extraId: string) => void;
  onOpenSaveAsin: (item: ConsolidatedShoppingItem) => void;
  onClearChecked: () => void;
}

export function ShopTab({
  toBuy,
  inPantry,
  checkedMap,
  storefront,
  shopScope,
  dinnersPerWeek,
  scopedDinnerTitles,
  onChangeShopScope,
  onChangeStorefront,
  onToggleChecked,
  onOverridePantry,
  onAddExtra,
  onRemoveExtra,
  onOpenSaveAsin,
  onClearChecked,
}: ShopTabProps) {
  const [showPantrySection, setShowPantrySection] = useState(false);
  const [extraName, setExtraName] = useState('');
  const [extraQty, setExtraQty] = useState('');
  const [infoItem, setInfoItem] = useState<ConsolidatedShoppingItem | null>(null);
  const [showGJoModal, setShowGJoModal] = useState(false);
  const [gjoSelectedKeys, setGJoSelectedKeys] = useState<Record<string, boolean>>({});

  const uncheckedItems = toBuy.filter((i) => !checkedMap[i.key]);
  const openGJoSheet = () => {
    // Pre-select Delicata squash if it's on the current unchecked list
    const initial: Record<string, boolean> = {};
    for (const item of uncheckedItems) {
      if (/delicata squash/i.test(item.name)) {
        initial[item.key] = true;
      }
    }
    setGJoSelectedKeys(initial);
    setShowGJoModal(true);
  };

  const checkedCount = toBuy.filter((i) => checkedMap[i.key]).length;
  const progressPct = toBuy.length > 0 ? Math.round((checkedCount / toBuy.length) * 100) : 0;

  // Tier 1: Unchecked items with saved 10-char ASINs for multi-ASIN cart
  const savedCartItems = toBuy
    .filter((item) => !checkedMap[item.key] && item.preferredAsin && /^[A-Z0-9]{10}$/i.test(item.preferredAsin))
    .map((item) => ({ asin: item.preferredAsin!, quantity: item.cartQuantity || 1 }));

  const multiCartUrl = buildMultiAsinCartUrl(savedCartItems);
  const groupedToBuy = groupByCategory(toBuy);

  const handleAddExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraName.trim()) return;
    onAddExtra(extraName.trim(), extraQty.trim() || '1');
    setExtraName('');
    setExtraQty('');
  };

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 10 }}>
        <div>
          <h1 className="section-title">Shop</h1>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
            {toBuy.length - checkedCount} left to order · {inPantry.length} covered by pantry
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {checkedCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClearChecked}>
              Uncheck
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#EDF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}
            onClick={openGJoSheet}
          >
            <MessageCircle size={14} /> {SMS_LABEL}
          </button>
        </div>
      </div>

      {/* Split-Order Scope Switcher (All Week vs Dinners 1-2 vs Dinners 3-4) */}
      <div className="segmented three" style={{ marginBottom: 8 }}>
        <button
          type="button"
          className={shopScope === 'all' ? 'active' : ''}
          onClick={() => onChangeShopScope('all')}
        >
          All Week ({dinnersPerWeek})
        </button>
        <button
          type="button"
          className={shopScope === 'first_half' ? 'active' : ''}
          onClick={() => onChangeShopScope('first_half')}
        >
          Dinners 1–2
        </button>
        <button
          type="button"
          className={shopScope === 'second_half' ? 'active' : ''}
          onClick={() => onChangeShopScope('second_half')}
        >
          {dinnersPerWeek === 3 ? 'Dinner 3' : 'Dinners 3–4'}
        </button>
      </div>
      {scopedDinnerTitles.length > 0 && (
        <div
          style={{
            fontSize: '0.74rem',
            color: 'var(--text-muted)',
            marginBottom: 10,
            padding: '0 2px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={scopedDinnerTitles.join(' · ')}
        >
          Ordering for: {scopedDinnerTitles.join(' · ')}
        </div>
      )}

      {/* Storefront Switcher */}
      <div className="segmented three" style={{ marginBottom: 12 }}>
        {(['amazon_grocery', 'amazon_fresh', 'whole_foods'] as Storefront[]).map((sf) => (
          <button
            key={sf}
            type="button"
            className={storefront === sf ? 'active' : ''}
            onClick={() => onChangeStorefront(sf)}
          >
            {STOREFRONT_META[sf].shortLabel}
          </button>
        ))}
      </div>

      {/* Progress & Multi-ASIN Cart CTA */}
      <div className="card" style={{ padding: 14, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 700, marginBottom: 6 }}>
          <span>Order Progress</span>
          <span style={{ color: 'var(--primary)' }}>
            {checkedCount} / {toBuy.length} ({progressPct}%)
          </span>
        </div>
        <div className="progress-track" style={{ marginBottom: 12 }}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        {multiCartUrl ? (
          <a
            href={multiCartUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-full"
          >
            <ShoppingCart size={16} />
            Add {savedCartItems.length} Saved Item{savedCartItems.length > 1 ? 's' : ''} to Amazon Cart
          </a>
        ) : (
          <div
            style={{
              background: 'var(--surface-muted)',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.4,
            }}
          >
            <strong>Tip:</strong> Tap <strong>Save Link / ASIN</strong> on your favorite in-stock items below to unlock one-tap <strong>Add Saved Items to Amazon Cart</strong>.
          </div>
        )}
      </div>

      {/* Add Extra Weekly Household Item */}
      <form
        onSubmit={handleAddExtra}
        className="card"
        style={{ padding: 10, marginBottom: 18, display: 'flex', gap: 6 }}
      >
        <input
          className="input"
          style={{ flex: 1, padding: '9px 11px', fontSize: '0.85rem' }}
          placeholder="Add milk, fruit, bread, coffee..."
          value={extraName}
          onChange={(e) => setExtraName(e.target.value)}
        />
        <input
          className="input"
          style={{ width: 72, padding: '9px 8px', fontSize: '0.85rem' }}
          placeholder="Qty"
          value={extraQty}
          onChange={(e) => setExtraQty(e.target.value)}
        />
        <button type="submit" className="btn btn-primary btn-sm" aria-label="Add item">
          <Plus size={16} />
        </button>
      </form>

      {/* Grouped Shopping List */}
      {groupedToBuy.map((group) => (
        <section key={group.category} className="aisle-group">
          <h2 className="aisle-title">
            <span>{group.category}</span>
            <span>{group.items.length}</span>
          </h2>

          {group.items.map((item) => {
            const checked = Boolean(checkedMap[item.key]);
            const preferredLink = buildPreferredProductUrl(item.preferredAsin, item.preferredUrl);
            const effectiveStorefront = (item.storefront || storefront) as Storefront;
            const searchLink = buildFilteredSearchUrl(item.name, effectiveStorefront);
            const hasSaved = Boolean(preferredLink);

            return (
              <div key={item.key} className={`shop-row ${checked ? 'checked' : ''}`}>
                <button
                  type="button"
                  className={`check-circle ${checked ? 'checked' : ''}`}
                  onClick={() => onToggleChecked(item.key)}
                  aria-label={`Check off ${item.name}`}
                >
                  {checked && <Check size={14} strokeWidth={3} />}
                </button>

                <div className="shop-info">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div className="shop-name">{item.name}</div>
                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--primary)', flexShrink: 0 }}>
                      {item.displayQuantity}
                    </div>
                  </div>

                  <div className="shop-sub">
                    <span>Used in: {item.usedIn.join(', ')}</span>
                    {item.overriddenToBuy && (
                      <span className="badge badge-amber">Running Low</span>
                    )}
                    {item.preferredAsin && (
                      <span className="badge badge-green">ASIN {item.preferredAsin}</span>
                    )}
                  </div>

                  <div className="shop-link-row">
                    {hasSaved ? (
                      <a
                        href={preferredLink!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="amazon-chip saved"
                      >
                        <BookmarkCheck size={13} />
                        Buy Saved Product
                        <ExternalLink size={11} />
                      </a>
                    ) : (
                      <a
                        href={searchLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="amazon-chip search"
                      >
                        Find on {STOREFRONT_META[storefront].shortLabel}
                        <ExternalLink size={11} />
                      </a>
                    )}

                    <button
                      type="button"
                      className="amazon-chip save-btn"
                      onClick={() => onOpenSaveAsin(item)}
                    >
                      <Bookmark size={12} />
                      {hasSaved ? 'Edit ASIN' : 'Save Link / ASIN'}
                    </button>

                    <button
                      type="button"
                      className="amazon-chip save-btn"
                      onClick={() => setInfoItem(item)}
                      aria-label={`Substitutes and tips for ${item.name}`}
                      title="Substitutes & local store tips"
                    >
                      <Info size={13} />
                    </button>

                    {item.isExtra && item.extraId && (
                      <button
                        type="button"
                        className="amazon-chip save-btn"
                        onClick={() => onRemoveExtra(item.extraId!)}
                        aria-label="Remove extra item"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ))}

      {/* Collapsible Already in Pantry Section */}
      {inPantry.length > 0 && (
        <div className="card" style={{ overflow: 'hidden', marginTop: 18 }}>
          <button
            type="button"
            onClick={() => setShowPantrySection((v) => !v)}
            style={{
              width: '100%',
              border: 'none',
              background: 'var(--primary-soft)',
              color: 'var(--primary)',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontFamily: 'inherit',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
            }}
          >
            <span>Already in Pantry ({inPantry.length} items subtracted)</span>
            {showPantrySection ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {showPantrySection && (
            <div style={{ padding: '6px 14px 10px' }}>
              {inPantry.map((item, idx) => (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '9px 0',
                    borderBottom: idx < inPantry.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.name}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                      Need {item.displayQuantity} ({item.usedIn.join(', ')})
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOverridePantry(item.key)}
                  >
                    + Need to Buy
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Substitutes & Out-of-Stock Tips Sheet */}
      {infoItem && (() => {
        const tip = getIngredientTip(infoItem.name, infoItem.category);
        return (
          <div className="modal-backdrop" onClick={() => setInfoItem(null)}>
            <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                    Substitutes &amp; Shopping Tips
                  </div>
                  <div className="serif" style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                    {infoItem.name}
                  </div>
                </div>
                <button className="icon-btn" onClick={() => setInfoItem(null)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>

              <div style={{ padding: 16 }}>
                <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  Not in stock? <strong>{tip.substitutes.slice(0, 2).join(' or ')}</strong> make great substitutes. {tip.summary}
                </p>

                <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Search Substitutes on {STOREFRONT_META[storefront].label}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  {tip.substitutes.map((sub) => (
                    <a
                      key={sub}
                      href={buildFilteredSearchUrl(sub, storefront)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary btn-full"
                      style={{ justifyContent: 'space-between' }}
                    >
                      <span>{sub}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--primary)', fontSize: '0.78rem' }}>
                        Find on {STOREFRONT_META[storefront].shortLabel} <ExternalLink size={13} />
                      </span>
                    </a>
                  ))}
                </div>

                {tip.localStoreTip && (
                  <div
                    className="card"
                    style={{
                      padding: '11px 13px',
                      background: 'var(--primary-soft)',
                      borderColor: '#C7E2D4',
                      color: 'var(--primary)',
                      fontSize: '0.82rem',
                      display: 'flex',
                      gap: 8,
                      alignItems: 'flex-start',
                      lineHeight: 1.45,
                      marginBottom: 12,
                    }}
                  >
                    <Store size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{tip.localStoreTip}</span>
                  </div>
                )}

                <a
                  href={buildSmsUrl([{ name: infoItem.name, displayQuantity: infoItem.displayQuantity }])}
                  className="btn btn-full"
                  style={{
                    background: '#1D4ED8',
                    color: '#FFFFFF',
                  }}
                >
                  <MessageCircle size={16} />
                  {SMS_RECIPIENT_NAME ? `Text ${SMS_RECIPIENT_NAME} to Grab This` : 'Text This Item'}
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Multi-Select SMS Modal */}
      {showGJoModal && (() => {
        const selectedItems = uncheckedItems.filter((i) => gjoSelectedKeys[i.key]);
        const previewMsg = buildSmsMessage(selectedItems);
        const smsHref = buildSmsUrl(selectedItems);

        return (
          <div className="modal-backdrop" onClick={() => setShowGJoModal(false)}>
            <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1D4ED8', textTransform: 'uppercase' }}>
                    Share via Text{SMS_RECIPIENT_PHONE ? ` · ${SMS_RECIPIENT_PHONE}` : ''}
                  </div>
                  <div className="serif" style={{ fontSize: '1.08rem', fontWeight: 700 }}>
                    {SMS_LABEL}
                  </div>
                </div>
                <button className="icon-btn" onClick={() => setShowGJoModal(false)} aria-label="Close">
                  <X size={18} />
                </button>
              </div>

              <div style={{ padding: 16 }}>
                <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Tap the items you want to share, then tap send to open a pre-filled text message.
                </p>

                <div className="card" style={{ padding: '4px 12px', maxHeight: 260, overflowY: 'auto', marginBottom: 14 }}>
                  {uncheckedItems.length === 0 ? (
                    <div style={{ padding: '16px 0', textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      All shopping items are already checked off!
                    </div>
                  ) : (
                    uncheckedItems.map((item, idx) => {
                      const picked = Boolean(gjoSelectedKeys[item.key]);
                      return (
                        <div
                          key={item.key}
                          onClick={() =>
                            setGJoSelectedKeys((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                          }
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 0',
                            cursor: 'pointer',
                            borderBottom: idx < uncheckedItems.length - 1 ? '1px solid var(--border)' : 'none',
                          }}
                        >
                          <div
                            className={`check-circle ${picked ? 'checked' : ''}`}
                            style={picked ? { background: '#1D4ED8', borderColor: '#1D4ED8', marginTop: 0 } : { marginTop: 0 }}
                          >
                            {picked && <Check size={14} strokeWidth={3} />}
                          </div>
                          <div style={{ flex: 1, fontWeight: 600, fontSize: '0.88rem' }}>{item.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            {item.displayQuantity}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Live Text Preview */}
                <div
                  style={{
                    background: '#F0F7FF',
                    border: '1px solid #BFDBFE',
                    borderRadius: 12,
                    padding: '10px 12px',
                    fontSize: '0.8rem',
                    color: '#1E3A8A',
                    whiteSpace: 'pre-line',
                    lineHeight: 1.45,
                    marginBottom: 14,
                  }}
                >
                  {previewMsg}
                </div>

                <a
                  href={smsHref}
                  className="btn btn-full"
                  style={{
                    background: selectedItems.length > 0 ? '#1D4ED8' : '#93C5FD',
                    color: '#FFFFFF',
                    pointerEvents: selectedItems.length > 0 ? 'auto' : 'none',
                  }}
                >
                  <MessageCircle size={16} />
                  {selectedItems.length > 0
                    ? `Open Text (${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''})`
                    : 'Select at least 1 item'}
                </a>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
