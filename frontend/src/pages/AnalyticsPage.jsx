import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import toast from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext.jsx';
import '../utils/chart.js';
import { chartDefaults } from '../utils/chart.js';
import analyticsService from '../services/analyticsService.js';
import { errorMessage } from '../services/api.js';
import { categoryColor, categoryIcon } from '../utils/categories.js';
import { formatCurrency } from '../utils/format.js';
import StatCard from '../components/StatCard.jsx';
import ChartCard from '../components/ChartCard.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { InlineLoader, Spinner } from '../components/Loader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const GRANULARITIES = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' }
];

export default function AnalyticsPage() {
  useDocumentTitle('Analytics');
  const { theme } = useTheme();

  const [range, setRange] = useState({ from: '', to: '' });
  const [granularity, setGranularity] = useState('daily');
  const [report, setReport] = useState(null);
  const [categoryData, setCategoryData] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const params = useMemo(() => {
    const p = {};
    if (range.from) p.from = range.from;
    if (range.to) p.to = range.to;
    return p;
  }, [range]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, catRes, trendRes] = await Promise.all([
        analyticsService.reports(params),
        analyticsService.category(params),
        analyticsService.trends({ ...params, granularity })
      ]);
      setReport(repRes.data);
      setCategoryData(catRes.data);
      setTrendData(trendRes.data);
    } catch (err) {
      setError(errorMessage(err, 'Could not load analytics.'));
    } finally {
      setLoading(false);
    }
  }, [params, granularity]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await analyticsService.exportCSV(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spendwise_report_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV downloaded — it matches your current filters');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const { grid, muted } = chartDefaults(theme);

  const doughnutData = {
    labels: (categoryData?.categories || []).map((c) => c.category),
    datasets: [
      {
        data: (categoryData?.categories || []).map((c) => c.total),
        backgroundColor: (categoryData?.categories || []).map((c) => categoryColor(c.category)),
        borderWidth: 0,
        hoverOffset: 8
      }
    ]
  };

  const monthly = report?.monthly || [];
  const monthlyBarData = {
    labels: monthly.map((m) => m.month),
    datasets: [
      {
        label: 'Monthly spending',
        data: monthly.map((m) => m.total),
        backgroundColor: monthly.map((m, i) => (i === monthly.length - 1 ? '#2563eb' : 'rgba(37, 99, 235, 0.45)')),
        borderRadius: 7,
        maxBarThickness: 44
      }
    ]
  };

  const series = trendData?.series || [];
  const trendLineData = {
    labels: series.map((p) => p.period),
    datasets: [
      {
        label: `${granularity} spending`,
        data: series.map((p) => p.total),
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: series.length > 40 ? 0 : 2.5,
        pointHitRadius: 12,
        borderWidth: 2.5
      }
    ]
  };

  const axisOpts = {
    scales: {
      x: { grid: { display: false }, ticks: { color: muted, maxTicksLimit: 12 } },
      y: { grid: { color: grid }, ticks: { color: muted, callback: (v) => `₹${v}` } }
    }
  };

  const change = report?.monthlyChange;

  return (
    <div className="animate-in">
      <div className="page-head">
        <div>
          <h1>Analytics & reports</h1>
          <p>Deep insights computed from your real expense records.</p>
        </div>
        <button type="button" className="btn btn-outline export-btn" onClick={handleExport} disabled={exporting}>
          {exporting ? <Spinner /> : '📥'} Export CSV
        </button>
      </div>

      <div className="filter-bar">
        <div className="field">
          <label htmlFor="an-from">From</label>
          <input id="an-from" type="date" className="input" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
        </div>
        <div className="field">
          <label htmlFor="an-to">To</label>
          <input id="an-to" type="date" className="input" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
        </div>
        <div className="field">
          <label>Trend granularity</label>
          <div className="row" style={{ gap: 6 }}>
            {GRANULARITIES.map((g) => (
              <button
                type="button"
                key={g.key}
                className={`btn btn-sm ${granularity === g.key ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setGranularity(g.key)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setRange({ from: '', to: '' })}
          disabled={!range.from && !range.to}
        >
          Clear filters
        </button>
      </div>

      {error && <div className="form-alert mb-3">⚠️ {error}</div>}
      {!report && !error && <InlineLoader label="Building your report…" />}

      {report && (
        <>
          <div className="stat-grid mb-3">
            <StatCard icon="💰" label="Total expenditure" value={formatCurrency(report.total)} sub="Selected period" tint="var(--primary-soft)" />
            <StatCard icon="🧾" label="Transactions" value={report.count} sub={`${report.activeDays} active day${report.activeDays === 1 ? '' : 's'}`} tint="var(--info-soft)" />
            <StatCard icon="📈" label="Average / day" value={formatCurrency(report.averageDaily)} sub={`${report.daysInPeriod} days in period`} tint="var(--success-soft)" />
            <StatCard
              icon="🔥"
              label="Highest spending day"
              value={report.highestDay ? formatCurrency(report.highestDay.total) : '—'}
              sub={report.highestDay ? `${report.highestDay.date} · ${report.highestDay.count} transactions` : 'No data'}
              tint="var(--warning-soft)"
            />
          </div>

          {change && (
            <div className={`warning-banner ${change.changeAmount > 0 ? 'warning' : ''}`} style={change.changeAmount <= 0 ? { background: 'var(--success-soft)', color: 'var(--success)' } : undefined}>
              <span aria-hidden="true">{change.changeAmount > 0 ? '📈' : '📉'}</span>
              <span>
                <strong>{change.currentMonth}</strong> spending is <strong>{formatCurrency(change.currentTotal)}</strong> vs{' '}
                <strong>{formatCurrency(change.previousTotal)}</strong> in {change.previousMonth} —{' '}
                {change.changeAmount > 0 ? 'up' : 'down'} by {formatCurrency(Math.abs(change.changeAmount))}
                {change.changePercentage !== null && ` (${Math.abs(change.changePercentage)}%)`}.
              </span>
            </div>
          )}

          <div className="chart-grid mb-3">
            <ChartCard title="Category breakdown" subtitle="Where your money went" className="chart-span-5">
              <div className="chart-box">
                {categoryData?.categories?.length ? (
                  <Doughnut
                    data={doughnutData}
                    options={{
                      maintainAspectRatio: false,
                      cutout: '62%',
                      plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 10, padding: 10, usePointStyle: true } },
                        tooltip: { callbacks: { label: (c) => ` ${c.label}: ${formatCurrency(c.raw)}` } }
                      }
                    }}
                  />
                ) : (
                  <InlineLoader label="No data for this period" />
                )}
              </div>
            </ChartCard>

            <ChartCard title="Monthly comparison" subtitle="Total spending per month" className="chart-span-7">
              <div className="chart-box">
                {monthly.length ? (
                  <Bar data={monthlyBarData} options={{ maintainAspectRatio: false, ...axisOpts }} />
                ) : (
                  <InlineLoader label="No data for this period" />
                )}
              </div>
            </ChartCard>

            <ChartCard title={`${granularity[0].toUpperCase()}${granularity.slice(1)} spending trend`} subtitle="Spending over time for the selected period" className="chart-span-12">
              <div className="chart-box short">
                {series.length ? (
                  <Line
                    data={trendLineData}
                    options={{
                      maintainAspectRatio: false,
                      interaction: { intersect: false, mode: 'index' },
                      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${formatCurrency(c.raw)}` } } },
                      ...axisOpts
                    }}
                  />
                ) : (
                  <InlineLoader label="No data for this period" />
                )}
              </div>
            </ChartCard>
          </div>

          <div className="card card-pad">
            <div className="card-header">
              <div>
                <h3 className="card-title">Highest spending categories</h3>
                <p className="card-subtitle">Ranked by amount spent in the selected period</p>
              </div>
            </div>

            {report.topCategories.length === 0 ? (
              <p className="text-muted text-sm">No expenses in this period.</p>
            ) : (
              <div className="top-cat-list">
                {report.topCategories.map((c) => (
                  <div className="top-cat-row" key={c.category}>
                    <div className="tc-head">
                      <span className="name">
                        <span aria-hidden="true">{categoryIcon(c.category)}</span> {c.category}
                      </span>
                      <span>
                        <strong>{formatCurrency(c.total)}</strong>{' '}
                        <span className="text-muted">· {c.percentage}% · {c.count} tx</span>
                      </span>
                    </div>
                    <ProgressBar percent={c.percentage} status="ok" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
