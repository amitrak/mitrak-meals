import { useState } from 'react';
import { Bookmark, BookmarkCheck, Search } from 'lucide-react';
import type { PantryItem } from '../types';
import { groupByCategory } from '../lib/shopping';

interface PantryTabProps {
  pantry: PantryItem[];
  onTogglePantry: (id: string, nextVal: boolean) => void;
  onEditPreferred: (item: PantryItem) => void;
}

export function PantryTab({ pantry, onTogglePantry, onEditPreferred }: PantryTabProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'in' | 'out' | 'saved'>('all');

  const inCount = pantry.filter((p) => p.inPantry).length;
  const outCount = pantry.length - inCount;
  const savedCount = pantry.filter((p) => p.preferredAsin || p.preferredUrl).length;

  const filtered = pantry.filter((item) => {
    if (query.trim()) {
      const q = query.toLowerCase();
      if (!item.ingredient.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
    }
    if (filter === 'in') return item.inPantry;
    if (filter === 'out') return !item.inPantry;
    if (filter === 'saved') return Boolean(item.preferredAsin || item.preferredUrl);
    return true;
  });

  const groups = groupByCategory(filtered);

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 12 }}>
        <div>
          <h1 className="section-title">Pantry</h1>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 2 }}>
            {inCount} in stock · {outCount} out · Toggles sync to Google Sheet
          </div>
        </div>
      </div>

      <div className="input-with-icon" style={{ marginBottom: 10 }}>
        <Search size={16} />
        <input
          className="input"
          placeholder="Search spices, oils, grains, beans..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="pill-row" style={{ marginBottom: 16 }}>
        <button type="button" className={`pill ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          All ({pantry.length})
        </button>
        <button type="button" className={`pill ${filter === 'in' ? 'active' : ''}`} onClick={() => setFilter('in')}>
          In Stock ({inCount})
        </button>
        <button type="button" className={`pill ${filter === 'out' ? 'active' : ''}`} onClick={() => setFilter('out')}>
          Out ({outCount})
        </button>
        <button type="button" className={`pill ${filter === 'saved' ? 'active' : ''}`} onClick={() => setFilter('saved')}>
          Saved ASIN ({savedCount})
        </button>
      </div>

      {groups.map((group) => (
        <section key={group.category} className="aisle-group">
          <h2 className="aisle-title">
            <span>{group.category}</span>
            <span>{group.items.length}</span>
          </h2>

          <div className="card" style={{ padding: '4px 12px' }}>
            {group.items.map((item, idx) => {
              const hasSaved = Boolean(item.preferredAsin || item.preferredUrl);
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '11px 0',
                    borderBottom: idx < group.items.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.ingredient}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <span>{item.typicalUnit}</span>
                      {item.preferredAsin && (
                        <span className="badge badge-green">ASIN {item.preferredAsin}</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="icon-btn"
                    style={{
                      width: 34,
                      height: 34,
                      color: hasSaved ? 'var(--primary)' : 'var(--text-muted)',
                      borderColor: hasSaved ? '#C2DFD0' : 'var(--border)',
                      background: hasSaved ? 'var(--primary-soft)' : 'var(--surface)',
                    }}
                    onClick={() => onEditPreferred(item)}
                    aria-label={`Save preferred Amazon product for ${item.ingredient}`}
                    title="Save Preferred Amazon Product / ASIN"
                  >
                    {hasSaved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                  </button>

                  <button
                    type="button"
                    className={`toggle-btn ${item.inPantry ? 'on' : ''}`}
                    onClick={() => onTogglePantry(item.id, !item.inPantry)}
                    role="switch"
                    aria-checked={item.inPantry}
                    aria-label={`${item.ingredient} in stock`}
                  >
                    <div className="toggle-knob" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
