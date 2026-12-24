import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import budgetService from '../services/budgetService.js';
import { errorMessage } from '../services/api.js';
import { CATEGORIES, categoryColor, categoryIcon } from '../utils/categories.js';
import { formatCurrency, monthLabel } from '../utils/format.js';
import ProgressBar from '../components/ProgressBar.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { InlineLoader, Spinner } from '../components/Loader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

const now = new Date();

export default function BudgetPage() {
  useDocumentTitle('Budgets');

  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState([]);
  const [spending, setSpending] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null); // budget doc being edited, or null = create
  const [values, setValues] = useState({ totalBudget: '', categoryBudgets: {} });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await budgetService.list({ month, year });
      setBudgets(res.data.budgets);
      setSpending(res.data.spending);
    } catch (err) {
      setError(errorMessage(err, 'Could not load budgets.'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    load();
  }, [load]);

  const budget = budgets[0] || null;

  const openCreate = () => {
    setEditing(null);
    setValues({ totalBudget: '', categoryBudgets: {} });
    setFormErrors({});
    setFormOpen(true);
  };

  const openEdit = () => {
    if (!budget) return;
    setEditing(budget);
    setValues({
      totalBudget: budget.totalBudget ?? '',
      categoryBudgets: { ...(budget.categoryBudgets || {}) }
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const setCategoryBudget = (cat) => (e) =>
    setValues((v) => ({ ...v, categoryBudgets: { ...v.categoryBudgets, [cat]: e.target.value } }));

  const handleSave = async (e) => {
    e.preventDefault();
    const errors = {};
    const total = Number(values.totalBudget);
    if (values.totalBudget === '' || !Number.isFinite(total) || total < 0) {
      errors.totalBudget = 'Enter a valid total budget (0 or more)';
    }
    for (const [cat, val] of Object.entries(values.categoryBudgets)) {
      if (val === '' || val === null || val === undefined) continue;
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) errors[cat] = 'Enter a valid amount';
    }
    setFormErrors(errors);
    if (Object.keys(errors).length) return;

    const categoryBudgets = {};
    for (const [cat, val] of Object.entries(values.categoryBudgets)) {
      if (val !== '' && val !== null && val !== undefined && Number(val) > 0) categoryBudgets[cat] = Number(val);
    }

    setSaving(true);
    try {
      const payload = { month, year, totalBudget: total, categoryBudgets };
      if (editing) await budgetService.update(editing._id, payload);
      else await budgetService.create(payload);
      toast.success(editing ? 'Budget updated' : 'Budget created');
      setFormOpen(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!budget) return;
    setDeleteLoading(true);
    try {
      await budgetService.remove(budget._id);
      toast.success('Budget deleted');
      setDeleting(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  const stepMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
    setFormOpen(false);
  };

  const catStatuses = budget?.categoryStatus || [];
  const warnings = [];
  if (budget?.status === 'over') warnings.push({ type: 'danger', text: `You have exceeded your total budget by ${formatCurrency(Math.abs(budget.remaining))}.` });
  else if (budget?.status === 'warning') warnings.push({ type: 'warning', text: `You have used ${budget.percentUsed}% of your total budget.` });
  for (const c of catStatuses) {
    if (c.status === 'over') warnings.push({ type: 'danger', text: `${c.category} is over its budget by ${formatCurrency(Math.abs(c.remaining))}.` });
    else if (c.status === 'warning') warnings.push({ type: 'warning', text: `${c.category} has used ${c.percentUsed}% of its budget.` });
  }

  return (
    <div className="animate-in">
      <div className="page-head">
        <div>
          <h1>Monthly budgets</h1>
          <p>Plan limits for the month and track real spending against them.</p>
        </div>
        <div className="month-nav">
          <button type="button" className="btn-icon" onClick={() => stepMonth(-1)} aria-label="Previous month">‹</button>
          <span className="ml">{monthLabel(month, year)}</span>
          <button type="button" className="btn-icon" onClick={() => stepMonth(1)} aria-label="Next month">›</button>
        </div>
      </div>

      {error && <div className="form-alert mb-3">⚠️ {error}</div>}
      {loading && <InlineLoader label="Loading budgets…" />}

      {!loading && !error && (
        <div className="stack">
          {warnings.map((w, i) => (
            <div key={i} className={`warning-banner ${w.type}`}>
              <span aria-hidden="true">{w.type === 'danger' ? '🚨' : '⚠️'}</span>
              <span>{w.text}</span>
            </div>
          ))}

          <div className="card budget-total-card">
            <div className="row-between" style={{ flexWrap: 'wrap' }}>
              <div>
                <div className="text-xs text-muted font-semibold">MONTHLY BUDGET SUMMARY</div>
                <div style={{ fontSize: 30, fontWeight: 800, marginTop: 4 }}>
                  {budget ? formatCurrency(budget.totalBudget) : '—'}
                </div>
                <div className="text-sm text-muted">
                  {budget
                    ? `${budget.percentUsed ?? 0}% used · ${monthLabel(month, year)}`
                    : `No budget set for ${monthLabel(month, year)}`}
                </div>
              </div>
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                {budget ? (
                  <>
                    <button type="button" className="btn btn-primary" onClick={openEdit}>Edit budget</button>
                    <button type="button" className="btn btn-danger-soft" onClick={() => setDeleting(true)}>Delete</button>
                  </>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={openCreate}>＋ Set budget for this month</button>
                )}
              </div>
            </div>

            {budget && (
              <>
                <div className="mt-3">
                  <ProgressBar percent={budget.percentUsed} status={budget.status} />
                </div>
                <div className="budget-numbers">
                  <div className="bn">
                    <div className="lbl">Budget</div>
                    <div className="val">{formatCurrency(budget.totalBudget)}</div>
                  </div>
                  <div className="bn">
                    <div className="lbl">Spent (actual)</div>
                    <div className="val" style={{ color: 'var(--primary)' }}>{formatCurrency(budget.spent)}</div>
                  </div>
                  <div className="bn">
                    <div className="lbl">Remaining</div>
                    <div className="val" style={{ color: budget.remaining < 0 ? 'var(--danger)' : 'var(--success)' }}>
                      {formatCurrency(budget.remaining)}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {!budget && !formOpen && (
            <div className="card">
              <div className="empty-state">
                <div className="empty-icon" aria-hidden="true">🎯</div>
                <h3>No budget for {monthLabel(month, year)}</h3>
                <p>
                  Set an overall monthly limit and optional category budgets. SpendWise then tracks your real spending
                  against these limits and warns you before you overspend.
                </p>
                <button type="button" className="btn btn-primary mt-2" onClick={openCreate}>
                  Set {monthLabel(month, year)} budget
                </button>
              </div>
            </div>
          )}

          {budget && catStatuses.length > 0 && (
            <div className="card card-pad">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Category budgets</h3>
                  <p className="card-subtitle">Limits vs actual spending per category</p>
                </div>
              </div>
              {catStatuses.map((c) => (
                <div className="budget-row" key={c.category}>
                  <div className="b-head">
                    <span className="b-cat">
                      <span
                        aria-hidden="true"
                        style={{ width: 9, height: 9, borderRadius: '50%', background: categoryColor(c.category), display: 'inline-block' }}
                      />
                      <span aria-hidden="true">{categoryIcon(c.category)}</span> {c.category}
                      {c.status === 'over' && <span className="badge badge-danger">Over budget</span>}
                      {c.status === 'warning' && <span className="badge badge-warning">Near limit</span>}
                      {c.status === 'none' && <span className="badge">No limit set</span>}
                    </span>
                    <span className="b-figures">
                      <span>Spent <strong>{formatCurrency(c.spent)}</strong></span>
                      {c.budget > 0 && <span>Limit <strong>{formatCurrency(c.budget)}</strong></span>}
                      {c.budget > 0 && (
                        <span style={{ color: c.remaining < 0 ? 'var(--danger)' : undefined }}>
                          {c.remaining < 0 ? 'Over by' : 'Remaining'} <strong>{formatCurrency(Math.abs(c.remaining))}</strong>
                        </span>
                      )}
                    </span>
                  </div>
                  <ProgressBar percent={c.percentUsed ?? 0} status={c.status} />
                </div>
              ))}
            </div>
          )}

          {spending && (
            <div className="card card-pad">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Actual spending this month</h3>
                  <p className="card-subtitle">Recorded expenses for {monthLabel(month, year)} — independent of budget limits</p>
                </div>
                <span className="badge badge-primary">{formatCurrency(spending.totalSpent)}</span>
              </div>
              {Object.keys(spending.byCategory).length === 0 ? (
                <p className="text-muted text-sm">No expenses recorded in this month yet.</p>
              ) : (
                <div className="detail-list">
                  {Object.entries(spending.byCategory)
                    .sort((a, b) => b[1].spent - a[1].spent)
                    .map(([cat, data]) => (
                      <div className="detail-row" key={cat}>
                        <span className="k">
                          <span aria-hidden="true">{categoryIcon(cat)}</span> {cat}
                        </span>
                        <span className="v">
                          {formatCurrency(data.spent)} <span className="text-muted text-xs">· {data.count} tx</span>
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {formOpen && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !saving && setFormOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Budget form">
            <h2 className="modal-title">{editing ? 'Edit budget' : `Set budget for ${monthLabel(month, year)}`}</h2>
            <p className="modal-desc">
              Budgets are planning limits — they never change your recorded expenses.
            </p>
            <form className="stack" onSubmit={handleSave} noValidate>
              <div className="field">
                <label htmlFor="total-budget">Overall monthly budget *</label>
                <input
                  id="total-budget"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  className={`input ${formErrors.totalBudget ? 'invalid' : ''}`}
                  placeholder="e.g. 30000"
                  value={values.totalBudget}
                  onChange={(e) => setValues((v) => ({ ...v, totalBudget: e.target.value }))}
                />
                {formErrors.totalBudget && <span className="field-error">{formErrors.totalBudget}</span>}
              </div>

              <div>
                <label className="font-semibold text-sm">Category budgets (optional)</label>
                <p className="hint mt-1">Leave a category empty if you do not want a limit for it.</p>
                <div className="grid-2 mt-2">
                  {CATEGORIES.map((c) => (
                    <div className="field" key={c.name}>
                      <label htmlFor={`cat-${c.name}`} className="text-xs">{c.icon} {c.name}</label>
                      <input
                        id={`cat-${c.name}`}
                        type="number"
                        min="0"
                        step="0.01"
                        className={`input ${formErrors[c.name] ? 'invalid' : ''}`}
                        placeholder="No limit"
                        value={values.categoryBudgets[c.name] ?? ''}
                        onChange={setCategoryBudget(c.name)}
                      />
                      {formErrors[c.name] && <span className="field-error">{formErrors[c.name]}</span>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving && <Spinner />} {editing ? 'Save changes' : 'Create budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleting}
        title="Delete this budget?"
        message={`Your ${monthLabel(month, year)} budget limits will be removed. Recorded expenses are not affected.`}
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(false)}
      />
    </div>
  );
}
