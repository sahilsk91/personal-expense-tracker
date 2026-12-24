import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const NAV = [
  { section: 'Overview' },
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/expenses', icon: '🧾', label: 'Expenses' },
  { to: '/analytics', icon: '📈', label: 'Analytics' },
  { section: 'Money' },
  { to: '/budget', icon: '🎯', label: 'Budgets' },
  { section: 'Account' },
  { to: '/profile', icon: '👤', label: 'Profile' },
  { to: '/settings', icon: '⚙️', label: 'Settings' }
];

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';

/** Dark navy sidebar with sectioned navigation (drawer on mobile). */
export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {open && <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">S</div>
          <div>
            <div className="brand-name">SpendWise</div>
            <div className="brand-tag">Expense Tracker</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV.map((item, idx) =>
            item.section ? (
              <div className="nav-section-label" key={`sec-${idx}`}>
                {item.section}
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                onClick={onClose}
              >
                <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar" aria-hidden="true">{initials(user?.name)}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="sidebar-user-name" title={user?.name}>{user?.name}</div>
            <div className="sidebar-user-email" title={user?.email}>{user?.email}</div>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={logout}
            title="Log out"
            aria-label="Log out"
            style={{ color: 'var(--sidebar-text)' }}
          >
            ⎋
          </button>
        </div>
      </aside>
    </>
  );
}
