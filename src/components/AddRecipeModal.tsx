import { useState } from 'react';
import { AlertTriangle, Camera, Link2, Plus, Trash2, X } from 'lucide-react';
import type { Recipe, RecipeIngredient, RecipeStep } from '../types';

interface AddRecipeModalProps {
  onAdd: (recipe: Omit<Recipe, 'id'>) => Promise<void>;
  onClose: () => void;
}

const CUISINES = ['American', 'Indian', 'Italian', 'Korean', 'Mediterranean', 'Mexican', 'Thai'];
const STYLES = ['Sheet Pan', 'One Pan', 'One Pot', 'One Pot + Oven', 'Slow Simmer'];
const FORBIDDEN_RE = /\b(salmon|tuna|shrimp|prawn|crab|lobster|clam|mussel|tilapia|cod|halibut|scallop|squid|calamari|mahi|trout|sardine|mackerel)\b/i;

function titleFromUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1] || parsed.hostname;
    const cleaned = last
      .replace(/^\d+-/, '')
      .replace(/\.(html?|php)$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (!cleaned) return `Recipe from ${parsed.hostname.replace(/^www\./, '')}`;
    return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
  } catch {
    return '';
  }
}

export function AddRecipeModal({ onAdd, onClose }: AddRecipeModalProps) {
  const [mode, setMode] = useState<'link' | 'full'>('link');

  // Quick Save Link state
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkCuisine, setLinkCuisine] = useState('Mediterranean');
  const [linkNote, setLinkNote] = useState('');

  // Full Recipe state
  const [title, setTitle] = useState('');
  const [cuisine, setCuisine] = useState('Mediterranean');
  const [cookingStyle, setCookingStyle] = useState('Sheet Pan');
  const [activeMin, setActiveMin] = useState(15);
  const [totalMin, setTotalMin] = useState(35);
  const [servings, setServings] = useState(4);
  const [imageUrl, setImageUrl] = useState('');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([
    { name: '', amount: 1, unit: 'lb', category: 'Protein' },
  ]);
  const [steps, setSteps] = useState<RecipeStep[]>([
    { instruction: '', isUnattended: false },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePhotoUpload = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 480;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setImageUrl(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedUrl = linkUrl.trim();
    if (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl)) {
      setError('Please paste a valid recipe URL starting with https://');
      return;
    }

    const finalTitle = linkTitle.trim() || titleFromUrl(trimmedUrl) || 'Saved Web Recipe';
    const noteStep = linkNote.trim()
      ? [{ instruction: `Note: ${linkNote.trim()}` }]
      : [];

    setSaving(true);
    try {
      await onAdd({
        title: finalTitle,
        cuisine: linkCuisine,
        cookingStyle: 'Saved Link',
        activeMin: 20,
        totalMin: 35,
        servings: 4,
        dietaryNotes: 'Saved Link · Ready to Add Full Ingredients',
        imageUrl: '/images/recipes/r01.webp',
        ingredients: [
          {
            name: 'See original recipe link for full ingredients',
            amount: 1,
            unit: '',
            category: 'Household & Extras',
          },
        ],
        steps: [
          { instruction: `Original recipe link: ${trimmedUrl}` },
          ...noteStep,
        ],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save link');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitFull = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a recipe title.');
      return;
    }
    if (activeMin > 30) {
      setError('Active hands-on prep/cook time must be 30 minutes or under.');
      return;
    }

    const cleanIngs = ingredients.filter((i) => i.name.trim());
    const cleanSteps = steps.filter((s) => s.instruction.trim());
    if (cleanIngs.length === 0) {
      setError('Add at least one ingredient.');
      return;
    }

    const fullText = `${title} ${JSON.stringify(cleanIngs)} ${JSON.stringify(cleanSteps)}`;
    if (FORBIDDEN_RE.test(fullText)) {
      setError('Dietary guardrail: No fish or shellfish proteins (sauces like fish sauce or Worcestershire are fine).');
      return;
    }

    setSaving(true);
    try {
      await onAdd({
        title: title.trim(),
        cuisine,
        cookingStyle,
        activeMin,
        totalMin: Math.max(totalMin, activeMin),
        servings,
        dietaryNotes: 'LDL-Friendly / High Fiber / No Fish',
        imageUrl: imageUrl.trim() || '/images/recipes/r01.webp',
        ingredients: cleanIngs,
        steps: cleanSteps.length ? cleanSteps : [{ instruction: 'Prepare and cook ingredients until done.' }],
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save recipe');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="serif" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
            Add a Recipe
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '14px 16px 0' }}>
          <div className="segmented" style={{ marginBottom: 4 }}>
            <button
              type="button"
              className={mode === 'link' ? 'active' : ''}
              onClick={() => { setError(null); setMode('link'); }}
            >
              Save a Link (Quick)
            </button>
            <button
              type="button"
              className={mode === 'full' ? 'active' : ''}
              onClick={() => { setError(null); setMode('full'); }}
            >
              Full Recipe
            </button>
          </div>
        </div>

        {mode === 'link' ? (
          <form onSubmit={handleSaveLink} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {error && (
              <div
                style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  padding: '10px 12px',
                  borderRadius: 12,
                  fontSize: '0.82rem',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Spotted something good on NYT Cooking or a blog? Paste the link here to save it straight to your Google Sheet so you can add full ingredients later.
            </p>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                Recipe Link *
              </label>
              <div className="input-with-icon">
                <Link2 size={16} />
                <input
                  className="input"
                  placeholder="https://cooking.nytimes.com/recipes/..."
                  value={linkUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLinkUrl(val);
                    if (!linkTitle && val.startsWith('http')) {
                      const guessed = titleFromUrl(val);
                      if (guessed) setLinkTitle(guessed);
                    }
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                Recipe Name (auto-filled or custom)
              </label>
              <input
                className="input"
                placeholder="e.g., NYT Crispy Gnocchi with Spinach"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                Cuisine
              </label>
              <select className="input" value={linkCuisine} onChange={(e) => setLinkCuisine(e.target.value)}>
                {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                Quick Note (optional)
              </label>
              <input
                className="input"
                placeholder="e.g., Swap butter for olive oil, try next week"
                value={linkNote}
                onChange={(e) => setLinkNote(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
              {saving ? 'Saving to Google Sheet...' : 'Save Recipe Link'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmitFull} style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {error && (
              <div
                style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  padding: '10px 12px',
                  borderRadius: 12,
                  fontSize: '0.82rem',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                Recipe Title *
              </label>
              <input
                className="input"
                placeholder="e.g., Lemon-Herb Chicken & Roasted Sweet Potato"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>Cuisine</label>
                <select className="input" value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
                  {CUISINES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>Style</label>
                <select className="input" value={cookingStyle} onChange={(e) => setCookingStyle(e.target.value)}>
                  {STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                  Active (≤30m)
                </label>
                <input
                  type="number"
                  min={5}
                  max={30}
                  className="input"
                  value={activeMin}
                  onChange={(e) => setActiveMin(Number(e.target.value))}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                  Total (min)
                </label>
                <input
                  type="number"
                  min={5}
                  max={90}
                  className="input"
                  value={totalMin}
                  onChange={(e) => setTotalMin(Number(e.target.value))}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                  Servings
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  className="input"
                  value={servings}
                  onChange={(e) => setServings(Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                Dish Photo (URL or Camera/Library)
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="https://... or choose photo"
                  value={imageUrl.startsWith('data:') ? 'Uploaded photo ready ✓' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <label className="btn btn-secondary" style={{ flexShrink: 0, cursor: 'pointer' }}>
                  <Camera size={16} />
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handlePhotoUpload(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Ingredients</label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setIngredients([...ingredients, { name: '', amount: 1, unit: 'cup', category: 'Produce' }])}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              {ingredients.map((ing, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '56px 70px 1fr 34px', gap: 6, marginBottom: 6 }}>
                  <input
                    type="number"
                    step="0.25"
                    className="input"
                    style={{ padding: '8px' }}
                    value={ing.amount}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[i] = { ...next[i], amount: Number(e.target.value) };
                      setIngredients(next);
                    }}
                  />
                  <input
                    className="input"
                    style={{ padding: '8px' }}
                    placeholder="unit"
                    value={ing.unit}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[i] = { ...next[i], unit: e.target.value };
                      setIngredients(next);
                    }}
                  />
                  <input
                    className="input"
                    style={{ padding: '8px' }}
                    placeholder="Ingredient name"
                    value={ing.name}
                    onChange={(e) => {
                      const next = [...ingredients];
                      next[i] = { ...next[i], name: e.target.value };
                      setIngredients(next);
                    }}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setIngredients(ingredients.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>Steps</label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setSteps([...steps, { instruction: '', isUnattended: false }])}
                >
                  <Plus size={14} /> Add Step
                </button>
              </div>
              {steps.map((st, i) => (
                <div key={i} style={{ marginBottom: 8 }}>
                  <textarea
                    className="input"
                    rows={2}
                    placeholder={`Step ${i + 1}...`}
                    value={st.instruction}
                    onChange={(e) => {
                      const next = [...steps];
                      next[i] = { ...next[i], instruction: e.target.value };
                      setSteps(next);
                    }}
                  />
                  <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(st.isUnattended)}
                      onChange={(e) => {
                        const next = [...steps];
                        next[i] = { ...next[i], isUnattended: e.target.checked };
                        setSteps(next);
                      }}
                    />
                    Unattended oven roasting / simmering step
                  </label>
                </div>
              ))}
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
              {saving ? 'Saving to Google Sheet...' : 'Save Recipe to Google Sheet'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
