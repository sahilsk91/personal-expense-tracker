import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar.jsx';
import Topbar from '../components/Topbar.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const TITLES = {
  '/dashboard': ['Dashboard', 'Your spending at a glance'],
  '/expenses': ['Expense history', 'Search, filter and manage your records'],
  '/expenses/new': ['Add expense', 'Record a new spending entry'],
  '/analytics': ['Analytics & reports', 'Understand where your money goes'],
  '/budget': ['Budgets', 'Plan monthly limits and track progress'],
  '/profile': ['Profile', 'Your account information'],
  '/settings': ['Settings', 'Appearance and preferences']
};

const MOBILE_NAV = [
  { to: '/dashboard', icon: '📊', label: 'Home' },
  { to: '/expenses', icon: '🧾', label: 'Expenses' },
  { to: '/expenses/new', icon: '➕', label: 'Add' },
  { to: '/analytics', icon: '📈', label: 'Analytics' },
  { to: '/budget', icon: '🎯', label: 'Budget' }
];

/** Authenticated app shell: sidebar + top bar + page outlet + mobile nav. */
export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const [title, subtitle] = TITLES[location.pathname] || ['SpendWise', ''];
  useDocumentTitle(title);

  return (
    <div className="app-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-area">
        <Topbar title={title} subtitle={subtitle} onMenuClick={() => setSidebarOpen(true)} />
        <main className="page-content">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {MOBILE_NAV.map((item) => (
          <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <span className="bnav-icon" aria-hidden="true">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
