import { useState } from 'react';
import { ExternalLink, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type { AppSettings, Storefront, SyncState } from '../types';
import { STOREFRONT_META } from '../lib/amazon';

interface SettingsModalProps {
  settings: AppSettings;
  syncState: SyncState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onSyncNow: () => Promise<void>;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  syncState,
  onUpdateSettings,
  onSyncNow,
  onClose,
}: SettingsModalProps) {
  const [appsScriptDraft, setAppsScriptDraft] = useState(settings.appsScriptUrl);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Hearth Meals
            </div>
            <div className="serif" style={{ fontSize: '1.08rem', fontWeight: 700 }}>
              Settings &amp; Sync
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Amazon Storefront Default */}
          <div className="card" style={{ padding: 14 }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1rem' }}>Default Grocery Storefront</h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Controls filtered in-stock search links in the Shop tab for your local delivery area.
            </p>
            <div className="segmented three" style={{ marginBottom: 8 }}>
              {(['amazon_grocery', 'amazon_fresh', 'whole_foods'] as Storefront[]).map((sf) => (
                <button
                  key={sf}
                  type="button"
                  className={settings.storefront === sf ? 'active' : ''}
                  onClick={() => onUpdateSettings({ storefront: sf })}
                >
                  {STOREFRONT_META[sf].shortLabel}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
              Active: {STOREFRONT_META[settings.storefront].description}
            </div>
          </div>

          {/* Household Defaults */}
          <div className="card" style={{ padding: 14 }}>
            <h3 style={{ margin: '0 0 10px', fontSize: '1rem' }}>Household Defaults</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                  Default Servings
                </label>
                <select
                  className="input"
                  value={settings.defaultServings}
                  onChange={(e) => onUpdateSettings({ defaultServings: Number(e.target.value) })}
                >
                  {[2, 3, 4, 6, 8].map((n) => (
                    <option key={n} value={n}>{n} servings</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
                  Suggest Week Target
                </label>
                <select
                  className="input"
                  value={settings.dinnersPerWeek}
                  onChange={(e) => onUpdateSettings({ dinnersPerWeek: Number(e.target.value) })}
                >
                  <option value={3}>3 dinners</option>
                  <option value={4}>4 dinners</option>
                </select>
              </div>
            </div>
          </div>

          {/* Google Sheets Two-Way Sync */}
          <div className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Google Sheets Backend</h3>
              <span className="badge badge-green">
                {syncState.mode === 'apps-script'
                  ? 'Apps Script Live'
                  : syncState.mode === 'local-api'
                  ? 'Live Sync Active'
                  : 'Offline Cache'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={syncState.syncing}
                onClick={onSyncNow}
              >
                <RefreshCw size={14} className={syncState.syncing ? 'spin' : ''} />
                {syncState.syncing ? 'Syncing...' : 'Sync Now'}
              </button>
              <a
                href={`https://docs.google.com/spreadsheets/d/${settings.spreadsheetId}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Open Sheet <ExternalLink size={13} />
              </a>
            </div>

            <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: 5 }}>
              Google Apps Script Web App URL
            </label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                style={{ fontSize: '0.8rem', padding: '9px 10px' }}
                placeholder="https://script.google.com/macros/s/.../exec"
                value={appsScriptDraft}
                onChange={(e) => setAppsScriptDraft(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onUpdateSettings({ appsScriptUrl: appsScriptDraft.trim() })}
              >
                Save
              </button>
            </div>
          </div>

          {/* Dietary Guardrails */}
          <div className="card" style={{ padding: 14, background: 'var(--primary-soft)', borderColor: '#C7E2D4' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--primary)', fontWeight: 700, marginBottom: 6 }}>
              <ShieldCheck size={17} /> Active Household Guardrails
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              <li><strong>LDL-Conscious:</strong> Lean proteins (chicken breast, 93% turkey, extra-lean pork tenderloin, tofu, beans, lentils), olive/avocado oil, high-fiber veggies.</li>
              <li><strong>No Fish / Shellfish Proteins:</strong> No cooking with fish or shrimp (umami sauces like Worcestershire, fish sauce, or oyster sauce are totally fine).</li>
              <li><strong>Under 30 Min Active:</strong> Unattended oven roasting or simmering clearly labeled.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
