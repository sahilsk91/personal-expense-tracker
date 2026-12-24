import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext.jsx';
import '../utils/chart.js';
import { chartDefaults } from '../utils/chart.js';
import dashboardService from '../services/dashboardService.js';
import analyticsService from '../services/analyticsService.js';
import { errorMessage } from '../services/api.js';
import { CATEGORIES, CHART_COLORS, categoryColor, categoryIcon } from '../utils/categories.js';
import { formatCurrency, formatDate } from '../utils/format.js';
import StatCard from '../components/StatCard.jsx';
import ChartCard from '../components/ChartCard.jsx';
import CategoryBadge from '../components/CategoryBadge.jsx';
import ExpenseFormModal from '../components/ExpenseFormModal.jsx';
import { InlineLoader, Spinner } from '../components/Loader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const EMPTY_FILTERS = { from: '', to: '', category: '' };

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { theme } = useTheme();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const params = useMemo(() => {
    const p = {};
    if (filters.from) p.from = filters.from;
    if (filters.to) p.to = filters.to;
    if (filters.category) p.category = filters.category;
    return p;
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, trendRes] = await Promise.all([
        dashboardService.summary(params),
        analyticsService.trends({ ...params, granularity: 'daily' })
      ]);
      setSummary(sumRes.data);
      setTrends(trendRes.data);
    } catch (err) {
      setError(errorMessage(err, 'Could not load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const hasFilters = Boolean(filters.from || filters.to || filters.category);

  const { grid, muted } = chartDefaults(theme);
  const chartText = muted;

  const doughnutData = {
    labels: (summary?.byCategory || []).map((c) => c.category),
    datasets: [
      {
        data: (summary?.byCategory || []).map((c) => c.total),
        backgroundColor: (summary?.byCategory || []).map((c) => categoryColor(c.category)),
        borderWidth: 0,
        hoverOffset: 8
      }
    ]
  };

  const trendSeries = trends?.series || [];
  const barData = {
    labels: trendSeries.map((p) => p.period.slice(5)),
    datasets: [
      {
        label: 'Daily spending',
        data: trendSeries.map((p) => p.total),
        backgroundColor: 'rgba(37, 99, 235, 0.75)',
        borderRadius: 6,
        maxBarThickness: 26
      }
    ]
  };

  let cumulative = 0;
  const lineData = {
    labels: trendSeries.map((p) => p.period.slice(5)),
    datasets: [
      {
        label: 'Cumulative spending',
        data: trendSeries.map((p) => (cumulative += p.total)),
        borderColor: '#10b981',
        backgroundColor: (ctx) => {
          const { chartArea, ctx: c } = ctx.chart;
          if (!chartArea) return 'rgba(16, 185, 129, 0.15)';
          const g = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          g.addColorStop(0, 'rgba(16, 185, 129, 0.35)');
          g.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
          return g;
        },
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        pointHitRadius: 12,
        borderWidth: 2.5
      }
    ]
  };

  const axisOpts = {
    scales: {
      x: { grid: { display: false }, ticks: { color: chartText, maxTicksLimit: 12 } },
      y: { grid: { color: grid }, ticks: { color: chartText, callback: (v) => `₹${v}` } }
    }
  };

  return (
    <div className="animate-in">
      <div className="page-head">
        <div>
          <h1>Welcome back{summary ? '' : '…'}</h1>
          <p>Here is your spending overview. All figures come from your recorded expenses.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setQuickAddOpen(true)}>
          ＋ Quick add expense
        </button>
      </div>

      <div className="filter-bar">
        <div className="field">
          <label htmlFor="dash-from">From</label>
          <input id="dash-from" type="date" className="input" value={filters.from} onChange={setFilter('from')} />
        </div>
        <div className="field">
          <label htmlFor="dash-to">To</label>
          <input id="dash-to" type="date" className="input" value={filters.to} onChange={setFilter('to')} />
        </div>
        <div className="field">
          <label htmlFor="dash-cat">Category</label>
          <select id="dash-cat" className="select" value={filters.category} onChange={setFilter('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.name} value={c.name}>{c.icon} {c.name}</option>
            ))}
          </select>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setFilters(EMPTY_FILTERS)}
            disabled={!hasFilters}
          >
            Clear filters
          </button>
          <button type="button" className="btn-icon" onClick={load} title="Refresh" aria-label="Refresh dashboard">
            {loading ? <Spinner /> : '⟳'}
          </button>
        </div>
      </div>

      {error && <div className="form-alert mb-3">⚠️ {error}</div>}

      {!summary && !error && <InlineLoader label="Crunching your numbers…" />}

      {summary && (
        <>
          <div className="stat-grid mb-3">
            <StatCard
              icon="💰"
              label="Total spending"
              value={formatCurrency(summary.totalExpenses)}
              sub={`${summary.daysInPeriod} day${summary.daysInPeriod === 1 ? '' : 's'} in selected period`}
              tint="var(--primary-soft)"
            />
            <StatCard
              icon="📅"
              label="This month"
              value={formatCurrency(summary.currentMonth.total)}
              sub={`${summary.currentMonth.count} transaction${summary.currentMonth.count === 1 ? '' : 's'}`}
              tint="var(--accent-soft)"
            />
            <StatCard
              icon="⚡"
              label="Today"
              value={formatCurrency(summary.today.total)}
              sub={`${summary.today.count} transaction${summary.today.count === 1 ? '' : 's'}`}
              tint="var(--warning-soft)"
            />
            <StatCard
              icon="🧾"
              label="Transactions"
              value={summary.transactionCount}
              sub="In selected period"
              tint="var(--info-soft)"
            />
            <StatCard
              icon="📈"
              label="Avg / day"
              value={formatCurrency(summary.averageDaily)}
              sub={`${formatCurrency(summary.averageActiveDay)} on days you spent`}
              tint="var(--success-soft)"
            />
            <StatCard
              icon={summary.highestCategory ? categoryIcon(summary.highestCategory.category) : '🏆'}
              label="Top category"
              value={summary.highestCategory ? summary.highestCategory.category : '—'}
              sub={summary.highestCategory ? `${formatCurrency(summary.highestCategory.total)} spent` : 'No expenses yet'}
              tint="var(--primary-soft)"
            />
          </div>

          <div className="chart-grid mb-3">
            <ChartCard
              title="Category distribution"
              subtitle="Share of spending by category"
              className="chart-span-4"
            >
              {summary.byCategory.length ? (
                <>
                  <div className="chart-box short">
                    <Doughnut
                      data={doughnutData}
                      options={{
                        maintainAspectRatio: false,
                        cutout: '68%',
                        plugins: {
                          legend: { position: 'bottom', labels: { boxWidth: 10, padding: 12, usePointStyle: true } },
                          tooltip: { callbacks: { label: (c) => ` ${c.label}: ${formatCurrency(c.raw)}` } }
                        }
                      }}
                    />
                  </div>
                  <div className="row-between mt-2 text-sm">
                    <span className="text-muted">Highest</span>
                    <strong>{summary.highestCategory?.category} · {formatCurrency(summary.highestCategory?.total || 0)}</strong>
                  </div>
                </>
              ) : (
                <div className="chart-box short">
                  <InlineLoader label="No data for this period" />
                </div>
              )}
            </ChartCard>

            <ChartCard
              title="Daily spending"
              subtitle={trends ? `${new Date(trends.period.from).toISOString().slice(0, 10)} → ${new Date(trends.period.to).toISOString().slice(0, 10)}` : ''}
              className="chart-span-8"
            >
              <div className="chart-box">
                <Bar data={barData} options={{ maintainAspectRatio: false, ...axisOpts }} />
              </div>
            </ChartCard>

            <ChartCard
              title="Spending trend"
              subtitle="Cumulative spending over time"
              className="chart-span-12"
            >
              <div className="chart-box short">
                <Line
                  data={lineData}
                  options={{
                    maintainAspectRatio: false,
                    interaction: { intersect: false, mode: 'index' },
                    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` Total: ${formatCurrency(c.raw)}` } } },
                    ...axisOpts
                  }}
                />
              </div>
            </ChartCard>
          </div>

          <div className="card card-pad">
            <div className="card-header">
              <div>
                <h3 className="card-title">Recent transactions</h3>
                <p className="card-subtitle">Your latest recorded expenses</p>
              </div>
              <Link to="/expenses" className="btn btn-ghost btn-sm">View all →</Link>
            </div>

            {summary.recentTransactions.length === 0 ? (
              <div className="empty-state" style={{ padding: '34px 20px' }}>
                <div className="empty-icon" aria-hidden="true">🌱</div>
                <h3>No expenses yet</h3>
                <p>Add your first expense and your dashboard will come to life.</p>
                <button type="button" className="btn btn-primary btn-sm mt-2" onClick={() => setQuickAddOpen(true)}>
                  Add first expense
                </button>
              </div>
            ) : (
              <div className="recent-list">
                {summary.recentTransactions.map((exp) => (
                  <div className="recent-item" key={exp._id}>
                    <div
                      className="recent-icon"
                      style={{ background: `${categoryColor(exp.category)}1f` }}
                      aria-hidden="true"
                    >
                      {categoryIcon(exp.category)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="recent-title" title={exp.title}>{exp.title}</div>
                      <div className="recent-meta">
                        <CategoryBadge category={exp.category} /> · {formatDate(exp.date)}
                      </div>
                    </div>
                    <div className="recent-amount">{formatCurrency(exp.amount)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <ExpenseFormModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} onSaved={load} />
    </div>
  );
}
