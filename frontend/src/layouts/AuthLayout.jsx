import { Outlet, Link } from 'react-router-dom';

/** Two-column layout for the login and registration pages. */
export default function AuthLayout() {
  return (
    <div className="auth-shell">
      <section className="auth-visual">
        <Link to="/" className="row" style={{ gap: 10, position: 'relative', zIndex: 1 }}>
          <div className="brand-mark">S</div>
          <span style={{ fontWeight: 700, fontSize: 17 }}>SpendWise</span>
        </Link>
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2>Take control of your money, one expense at a time.</h2>
          <p>
            Record daily spending, watch your categories, set monthly budgets and export reports — all from one clean
            dashboard.
          </p>
          <ul className="auth-points">
            <li>✅ Secure JWT authentication with hashed passwords</li>
            <li>📊 Real charts computed from your own records</li>
            <li>🎯 Category budgets with overspend warnings</li>
            <li>📥 CSV export that respects your filters</li>
          </ul>
        </div>
        <p style={{ fontSize: 12.5, opacity: 0.7, position: 'relative', zIndex: 1 }}>
          Personal Expense Tracker · Academic project
        </p>
      </section>

      <section className="auth-form-side">
        <div className="auth-card">
          <Outlet />
        </div>
      </section>
    </div>
  );
}
