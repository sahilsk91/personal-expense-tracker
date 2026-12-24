import { useState } from 'react';
import toast from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import analyticsService from '../services/analyticsService.js';
import { errorMessage } from '../services/api.js';
import { Spinner } from '../components/Loader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const OPTIONS = [
  { key: 'light', emoji: '☀️', label: 'Light', desc: 'Bright, clean dashboard' },
  { key: 'dark', emoji: '🌙', label: 'Dark', desc: 'Easy on the eyes at night' },
  { key: 'system', emoji: '🖥️', label: 'System', desc: 'Match your OS setting' }
];

export default function SettingsPage() {
  useDocumentTitle('Settings');
  const { pref, setTheme, theme } = useTheme();
  const { logout, user } = useAuth();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await analyticsService.exportCSV({});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spendwise_all_expenses_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV downloaded');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="animate-in stack" style={{ maxWidth: 760 }}>
      <div className="card card-pad">
        <div className="card-header">
          <div>
            <h3 className="card-title">Appearance</h3>
            <p className="card-subtitle">Currently using the {theme} theme</p>
          </div>
        </div>
        <div className="theme-options">
          {OPTIONS.map((opt) => (
            <button
              type="button"
              key={opt.key}
              className={`theme-option ${pref === opt.key ? 'selected' : ''}`}
              onClick={() => {
                setTheme(opt.key);
                toast.success(`Theme set to ${opt.label}`);
              }}
              aria-pressed={pref === opt.key}
            >
              <div className="t-emoji" aria-hidden="true">{opt.emoji}</div>
              <div className="t-label">{opt.label}</div>
              <div className="t-desc">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="card card-pad">
        <div className="card-header">
          <div>
            <h3 className="card-title">Your data</h3>
            <p className="card-subtitle">Export everything you have recorded so far</p>
          </div>
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={handleExport} disabled={exporting}>
            {exporting ? <Spinner /> : '📥'} Export all expenses (CSV)
          </button>
        </div>
      </div>

      <div className="card card-pad">
        <div className="card-header">
          <div>
            <h3 className="card-title">Session</h3>
            <p className="card-subtitle">Signed in as {user?.email}</p>
          </div>
        </div>
        <p className="text-secondary text-sm">
          Your session is stored on this device so you stay logged in after a refresh. Logging out clears it immediately.
        </p>
        <button type="button" className="btn btn-danger-soft mt-2" onClick={logout}>
          Log out of this device
        </button>
      </div>

      <p className="text-xs text-muted">
        SpendWise · Personal Expense Tracker · React + Express + MongoDB · v1.0
      </p>
    </div>
  );
}
