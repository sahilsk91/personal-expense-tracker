import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const FEATURES = [
  { icon: '🧾', title: 'Effortless tracking', desc: 'Add expenses in seconds with title, amount, category, date and an optional note.' },
  { icon: '📊', title: 'Real dashboards', desc: 'Totals, trends and category charts are computed live from your own records.' },
  { icon: '🎯', title: 'Monthly budgets', desc: 'Set overall and category budgets with progress bars and overspend warnings.' },
  { icon: '🔍', title: 'Powerful filters', desc: 'Search, filter by category and date range, sort by date or amount, paginate.' },
  { icon: '📈', title: 'Analytics & reports', desc: 'Daily, weekly and monthly trends with month-over-month comparison.' },
  { icon: '📥', title: 'CSV export', desc: 'Download any filtered report as a CSV file that matches your exact filters.' }
];

const BARS = [42, 68, 35, 80, 55, 92, 61, 47, 74, 38, 85, 58];

export default function LandingPage() {
  useDocumentTitle('');
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="brand">
          <div className="brand-mark">S</div>
          SpendWise
        </div>
        <div className="landing-links">
          <a href="#features">Features</a>
          <Link to="/login">Log in</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get started</Link>
        </div>
      </nav>

      <section className="hero">
        <div>
          <span className="hero-kicker">💸 Personal Expense Tracker</span>
          <h1>
            Know exactly where your <span className="grad">money goes</span>.
          </h1>
          <p className="lead">
            SpendWise is a modern, secure expense manager. Record daily spending, explore beautiful charts, set
            monthly budgets and export reports — built with React, Node.js, Express and MongoDB.
          </p>
          <div className="hero-cta">
            <Link to="/register" className="btn btn-primary btn-lg">Create free account</Link>
            <Link to="/login" className="btn btn-outline btn-lg">I already have an account</Link>
          </div>
          <div className="hero-stats">
            <div>
              <div className="hs-value">10+</div>
              <div className="hs-label">Expense categories</div>
            </div>
            <div>
              <div className="hs-value">3</div>
              <div className="hs-label">Chart types</div>
            </div>
            <div>
              <div className="hs-value">JWT</div>
              <div className="hs-label">Secure authentication</div>
            </div>
            <div>
              <div className="hs-value">CSV</div>
              <div className="hs-label">Report export</div>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-card">
            <div className="row-between">
              <div>
                <div className="text-xs text-muted font-semibold">THIS MONTH</div>
                <div style={{ fontSize: 26, fontWeight: 800 }}>₹18,420</div>
              </div>
              <span className="badge badge-success">▼ 12% vs last month</span>
            </div>
            <div className="mock-bars">
              {BARS.map((h, i) => (
                <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />
              ))}
            </div>
            <div className="row-between mt-2 text-xs text-muted">
              <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
            </div>
          </div>
          <div className="hero-card-2">
            <div className="text-xs text-muted font-semibold">TOP CATEGORY</div>
            <div className="row mt-1" style={{ gap: 8 }}>
              <span style={{ fontSize: 18 }}>🍔</span>
              <span className="font-semibold">Food</span>
            </div>
            <div className="text-sm text-muted mt-1">₹6,180 · 34% of spend</div>
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <h2>Everything you need to manage daily expenses</h2>
        <p className="sub">A complete, demo-ready project — no fake data, no placeholder buttons.</p>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature" key={f.title}>
              <div className="f-icon" aria-hidden="true">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="landing-footer">
        Personal Expense Tracker · React + Express + MongoDB · Built for academic demonstration
      </footer>
    </div>
  );
}
