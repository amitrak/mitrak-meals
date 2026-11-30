import { useState } from 'react';
import {
  ArrowLeftRight,
  CalendarCheck,
  Check,
  Clock,
  ExternalLink,
  Flame,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import type { CookHistoryEntry, PantryItem, Recipe } from '../types';
import {
  applyProteinSwapToRecipe,
  formatScaledQuantity,
  getProteinSwapOptions,
  ingredientMatchesPantry,
} from '../lib/shopping';

interface CookingModalProps {
  recipe: Recipe;
  servings: number;
  status?: 'Planned' | 'Cooked' | 'Skipped';
  proteinOverride?: string;
  history?: CookHistoryEntry;
  pantry: PantryItem[];
  onChangeServings: (servings: number) => void;
  onChangeProtein?: (proteinName: string | undefined) => void;
  onMarkCooked: () => void;
  onSaveFeedback: (rating: number | undefined, notes: string) => void;
  onClose: () => void;
}

function formatShortDate(iso: string): string {
  try {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

export function CookingModal({
  recipe,
  servings,
  status,
  proteinOverride,
  history,
  pantry,
  onChangeServings,
  onChangeProtein,
  onMarkCooked,
  onSaveFeedback,
  onClose,
}: CookingModalProps) {
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [draftRating, setDraftRating] = useState<number>(history?.rating || 0);
  const [draftNotes, setDraftNotes] = useState<string>(history?.notes || '');

  const swapConfig = getProteinSwapOptions(recipe);
  const effectiveRecipe = applyProteinSwapToRecipe(recipe, proteinOverride);
  const scale = servings / (recipe.servings || 4);

  const toggleStep = (idx: number) => {
    setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleCookedClick = () => {
    onMarkCooked();
    setDraftRating(history?.rating || 0);
    setDraftNotes(history?.notes || '');
    setShowFeedbackForm(true);
  };

  const handleSaveFeedback = () => {
    onSaveFeedback(draftRating > 0 ? draftRating : undefined, draftNotes.trim());
    setShowFeedbackForm(false);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              {recipe.cuisine} · {(recipe.cookingStyle || '').split('·')[0].trim()}
            </div>
            <div className="serif" style={{ fontSize: '1.02rem', fontWeight: 700 }}>
              Cooking View
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ position: 'relative', aspectRatio: '16 / 10', background: 'var(--surface-muted)' }}>
          <img
            src={recipe.imageUrl}
            alt={recipe.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div className="meal-hero-overlay" />
          <div className="meal-hero-tags">
            <span className="glass-chip active-time">
              <Flame size={12} /> {recipe.activeMin} min active
            </span>
            <span className="glass-chip">
              <Clock size={12} /> {recipe.totalMin} min total
            </span>
          </div>
        </div>

        <div style={{ padding: '16px' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.4rem', lineHeight: 1.2 }}>{recipe.title}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            <span className="badge badge-green">
              <ShieldCheck size={12} /> {recipe.dietaryNotes}
            </span>
            {history && history.timesCooked > 0 && (
              <span className="badge badge-amber">
                <CalendarCheck size={12} />
                {history.timesCooked === 1
                  ? `Last cooked ${formatShortDate(history.lastCookedAt)}`
                  : `Cooked ${history.timesCooked} times · Last ${formatShortDate(history.lastCookedAt)}`}
              </span>
            )}
          </div>

          {/* Existing Rating & Notes Summary (if any) */}
          {(history?.rating || history?.notes) && !showFeedbackForm && (
            <div
              className="card"
              style={{
                padding: '11px 13px',
                marginBottom: 14,
                background: '#FFFDF7',
                borderColor: '#F5D68E',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: history.notes ? 6 : 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {history.rating ? (
                    Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        size={15}
                        color="#D97706"
                        fill={i < history.rating! ? '#D97706' : 'none'}
                      />
                    ))
                  ) : (
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400E' }}>Your Notes</span>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 8px', fontSize: '0.74rem' }}
                  onClick={() => {
                    setDraftRating(history.rating || 0);
                    setDraftNotes(history.notes || '');
                    setShowFeedbackForm(true);
                  }}
                >
                  Edit
                </button>
              </div>
              {history.notes && (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  &ldquo;{history.notes}&rdquo;
                </div>
              )}
            </div>
          )}

          {/* Serving Size Scaler */}
          <div
            className="card"
            style={{
              padding: '12px 14px',
              marginBottom: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Servings</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Auto-scales ingredient quantities
              </div>
            </div>
            <div className="stepper">
              <button onClick={() => onChangeServings(Math.max(1, servings - 1))} aria-label="Decrease servings">
                <Minus size={14} />
              </button>
              <span>{servings} serv</span>
              <button onClick={() => onChangeServings(Math.min(12, servings + 1))} aria-label="Increase servings">
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Swappable Protein Selector */}
          {swapConfig && onChangeProtein && (
            <div className="card" style={{ padding: '12px 14px', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem', marginBottom: 8 }}>
                <ArrowLeftRight size={14} color="var(--primary)" />
                Swap Protein
                <span style={{ fontSize: '0.73rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                  (auto-updates Shop list)
                </span>
              </div>
              <div className="pill-row">
                {swapConfig.options.map((opt) => {
                  const isSelected =
                    (proteinOverride || swapConfig.defaultProtein) === opt.ingredientName;
                  return (
                    <button
                      key={opt.ingredientName}
                      type="button"
                      className={`pill ${isSelected ? 'active' : ''}`}
                      onClick={() =>
                        onChangeProtein(
                          opt.ingredientName === swapConfig.defaultProtein ? undefined : opt.ingredientName
                        )
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Scaled Ingredients */}
          <h3 style={{ margin: '0 0 10px', fontSize: '1.08rem' }}>
            Ingredients ({effectiveRecipe.ingredients.length})
          </h3>
          <div className="card" style={{ padding: '6px 14px', marginBottom: 20 }}>
            {effectiveRecipe.ingredients.map((ing, i) => {
              const pMatch = pantry.find((p) => ingredientMatchesPantry(ing.name, p.ingredient));
              const haveIt = Boolean(pMatch?.inPantry);
              return (
                <div
                  key={`${ing.name}-${i}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 0',
                    borderBottom: i < effectiveRecipe.ingredients.length - 1 ? '1px solid var(--border)' : 'none',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--primary)', marginRight: 6 }}>
                        {formatScaledQuantity(ing.amount, ing.unit, scale)}
                      </span>
                      {ing.name}
                    </div>
                    {ing.notes && (
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{ing.notes}</div>
                    )}
                  </div>
                  <span className={`badge ${haveIt ? 'badge-green' : 'badge-coral'}`}>
                    {haveIt ? 'In Pantry' : 'Buy'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Numbered Steps */}
          <h3 style={{ margin: '0 0 10px', fontSize: '1.08rem' }}>Steps</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {recipe.steps.map((step, idx) => {
              const done = Boolean(checkedSteps[idx]);
              return (
                <div
                  key={idx}
                  className="card"
                  onClick={() => toggleStep(idx)}
                  style={{
                    padding: '13px 14px',
                    display: 'flex',
                    gap: 12,
                    cursor: 'pointer',
                    opacity: done ? 0.55 : 1,
                    background: step.isUnattended && !done ? '#FFFDF5' : 'var(--surface)',
                    borderColor: step.isUnattended && !done ? '#F5D68E' : 'var(--border)',
                  }}
                >
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: done ? 'var(--primary)' : 'var(--primary-soft)',
                      color: done ? '#fff' : 'var(--primary)',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {done ? <Check size={14} /> : idx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    {step.isUnattended && (
                      <div style={{ marginBottom: 5 }}>
                        <span className="badge badge-amber">
                          ⏱ Hands-off{step.durationMin ? ` · ~${step.durationMin} min` : ''}
                        </span>
                      </div>
                    )}
                    <div
                      style={{
                        fontSize: '0.9rem',
                        lineHeight: 1.5,
                        textDecoration: done ? 'line-through' : 'none',
                      }}
                    >
                      {(() => {
                        const urlMatch = step.instruction.match(/(https?:\/\/\S+)/i);
                        if (!urlMatch) return step.instruction;
                        const href = urlMatch[1];
                        return (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="btn btn-primary btn-sm"
                          >
                            Open Original Recipe <ExternalLink size={13} />
                          </a>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Post-Cook Rating & Notes Card */}
          {showFeedbackForm ? (
            <div
              className="card"
              style={{
                padding: 16,
                background: 'var(--primary-soft)',
                borderColor: '#B7DCC8',
                marginBottom: 8,
              }}
            >
              <div className="serif" style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--primary)', marginBottom: 4 }}>
                Nice work! How was it?
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                Rate this meal &amp; save any notes for next time.
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setDraftRating(starVal)}
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      border: '1px solid #E2C77D',
                      background: draftRating >= starVal ? '#FEF3C7' : '#FFFFFF',
                      color: draftRating >= starVal ? '#D97706' : '#C5BEB2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                    aria-label={`Rate ${starVal} stars`}
                  >
                    <Star size={20} fill={draftRating >= starVal ? '#D97706' : 'none'} />
                  </button>
                ))}
              </div>

              <textarea
                className="input"
                rows={3}
                placeholder="Add notes (e.g., Kids loved it! Add extra lime or less chili next time...)"
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                style={{ marginBottom: 12, background: '#FFFFFF' }}
              />

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowFeedbackForm(false)}
                >
                  Skip
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleSaveFeedback}
                >
                  <Check size={16} /> Save Rating &amp; Notes
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-primary btn-full" onClick={handleCookedClick}>
                <Check size={17} />
                {status === 'Cooked' ? 'Mark Meal as Cooked Again' : 'Mark Meal as Cooked'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => {
                  setDraftRating(history?.rating || 0);
                  setDraftNotes(history?.notes || '');
                  setShowFeedbackForm(true);
                }}
              >
                <MessageSquare size={15} />
                {history?.rating || history?.notes ? 'Edit Rating & Notes' : 'Rate Recipe / Add Notes'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
