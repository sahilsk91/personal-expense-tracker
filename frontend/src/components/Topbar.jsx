import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';

/** Sticky top bar: page title, quick actions and theme switch. */
export default function Topbar({ title, subtitle, onMenuClick }) {
  return (
    <header className="topbar">
      <div className="row" style={{ gap: 12, minWidth: 0 }}>
        <button
          type="button"
          className="btn-icon hamburger"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          style={{ fontSize: 20 }}
        >
          ☰
        </button>
        <div style={{ minWidth: 0 }}>
          <div className="topbar-title">{title}</div>
          {subtitle && <div className="topbar-sub">{subtitle}</div>}
        </div>
      </div>

      <div className="row" style={{ gap: 8 }}>
        <Link to="/expenses/new" className="btn btn-primary btn-sm" style={{ display: 'inline-flex' }}>
          <span aria-hidden="true">＋</span> Add expense
        </Link>
        <ThemeToggle />
        <Link to="/profile" className="btn-icon" title="Profile" aria-label="Profile" style={{ fontSize: 18 }}>
          👤
        </Link>
      </div>
    </header>
  );
}
