import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import dashboardService from '../services/dashboardService.js';
import { InlineLoader } from '../components/Loader.jsx';
import { errorMessage } from '../services/api.js';
import { formatCurrency, formatDateTime } from '../utils/format.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';

/** Account overview with real statistics from the API. */
export default function ProfilePage() {
  useDocumentTitle('Profile');
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    dashboardService
      .summary({})
      .then((res) => {
        if (!cancelled) setStats(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="animate-in profile-grid">
      <div className="card profile-card">
        <div className="avatar avatar-lg" style={{ margin: '0 auto' }} aria-hidden="true">
          {initials(user?.name)}
        </div>
        <h2 style={{ marginTop: 14, fontSize: 19 }}>{user?.name}</h2>
        <p className="text-muted text-sm">{user?.email}</p>
        <span className="badge badge-primary mt-2">Active account</span>
        <div className="mt-3">
          <Link to="/settings" className="btn btn-outline btn-sm">Edit preferences</Link>
        </div>
      </div>

      <div className="stack">
        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Account information</h3>
              <p className="card-subtitle">Basic details of your SpendWise account</p>
            </div>
          </div>
          <div className="detail-list">
            <div className="detail-row">
              <span className="k">Name</span>
              <span className="v">{user?.name}</span>
            </div>
            <div className="detail-row">
              <span className="k">Email</span>
              <span className="v">{user?.email}</span>
            </div>
            <div className="detail-row">
              <span className="k">Account created</span>
              <span className="v">{user?.createdAt ? formatDateTime(user.createdAt) : '—'}</span>
            </div>
            <div className="detail-row">
              <span className="k">Last updated</span>
              <span className="v">{user?.updatedAt ? formatDateTime(user.updatedAt) : '—'}</span>
            </div>
            <div className="detail-row">
              <span className="k">User ID</span>
              <span className="v text-xs">{user?._id}</span>
            </div>
          </div>
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Spending summary</h3>
              <p className="card-subtitle">All-time figures from your recorded expenses</p>
            </div>
            <Link to="/dashboard" className="btn btn-ghost btn-sm">Dashboard →</Link>
          </div>

          {error && <div className="form-alert">⚠️ {error}</div>}
          {!stats && !error && <InlineLoader label="Loading your stats…" />}

          {stats && (
            <div className="budget-numbers" style={{ marginTop: 0 }}>
              <div className="bn">
                <div className="lbl">Total spent</div>
                <div className="val">{formatCurrency(stats.totalExpenses)}</div>
              </div>
              <div className="bn">
                <div className="lbl">Transactions</div>
                <div className="val">{stats.transactionCount}</div>
              </div>
              <div className="bn">
                <div className="lbl">This month</div>
                <div className="val">{formatCurrency(stats.currentMonth.total)}</div>
              </div>
            </div>
          )}
        </div>

        <div className="card card-pad">
          <div className="card-header">
            <div>
              <h3 className="card-title">Security</h3>
              <p className="card-subtitle">How your account is protected</p>
            </div>
          </div>
          <ul className="detail-list" style={{ listStyle: 'none', padding: 0 }}>
            <li className="detail-row"><span className="k">Password</span><span className="v text-success">🔒 Hashed with bcrypt</span></li>
            <li className="detail-row"><span className="k">Session</span><span className="v">JWT, expires in 7 days</span></li>
            <li className="detail-row"><span className="k">Data access</span><span className="v">Restricted to your account only</span></li>
          </ul>
        </div>
      </div>
    </div>
  );
}
