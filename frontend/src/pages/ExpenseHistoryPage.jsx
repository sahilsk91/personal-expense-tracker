import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import expenseService from '../services/expenseService.js';
import dashboardService from '../services/dashboardService.js';
import { errorMessage } from '../services/api.js';
import { CATEGORIES } from '../utils/categories.js';
import { formatCurrency } from '../utils/format.js';
import useDebounce from '../hooks/useDebounce.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import ExpenseTable from '../components/ExpenseTable.jsx';
import ExpenseFormModal from '../components/ExpenseFormModal.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Pagination from '../components/Pagination.jsx';
import { Spinner } from '../components/Loader.jsx';

const EMPTY = { search: '', category: '', from: '', to: '', sort: 'date', order: 'desc' };

export default function ExpenseHistoryPage() {
  useDocumentTitle('Expense history');

  const [filters, setFilters] = useState(EMPTY);
  const debouncedSearch = useDebounce(filters.search, 400);
  const [page, setPage] = useState(1);

  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filteredTotal, setFilteredTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(null); // expense object or null
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const params = useCallback(() => {
    const p = { page, limit: 10, sort: filters.sort, order: filters.order };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filters.category) p.category = filters.category;
    if (filters.from) p.from = filters.from;
    if (filters.to) p.to = filters.to;
    return p;
  }, [page, filters, debouncedSearch]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const query = params();
      const [listRes, sumRes] = await Promise.all([
        expenseService.list(query),
        dashboardService.summary({ from: query.from, to: query.to, category: query.category })
      ]);
      setExpenses(listRes.data.expenses);
      setPagination(listRes.data.pagination);
      setFilteredTotal({ total: sumRes.data.totalExpenses, count: sumRes.data.transactionCount });
    } catch (err) {
      setError(errorMessage(err, 'Could not load expenses.'));
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  // Any filter change resets to the first page.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters.category, filters.from, filters.to, filters.sort, filters.order]);

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));

  const toggleSort = (field) => {
    setFilters((f) => {
      if (f.sort === field) return { ...f, order: f.order === 'asc' ? 'desc' : 'asc' };
      return { ...f, sort: field, order: field === 'amount' ? 'desc' : 'desc' };
    });
  };

  const hasFilters = Boolean(
    filters.search || filters.category || filters.from || filters.to || filters.sort !== 'date' || filters.order !== 'desc'
  );

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await expenseService.remove(deleting._id);
      toast.success('Expense deleted');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="animate-in">
      <div className="page-head">
        <div>
          <h1>Expense history</h1>
          <p>Search, filter, sort and manage every expense you have recorded.</p>
        </div>
        <Link to="/expenses/new" className="btn btn-primary">＋ Add expense</Link>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <span className="search-icon" aria-hidden="true">🔍</span>
          <input
            className="input"
            placeholder="Search by title or note…"
            value={filters.search}
            onChange={setFilter('search')}
            aria-label="Search expenses"
          />
        </div>

        <select className="select" style={{ width: 'auto', minWidth: 170 }} value={filters.category} onChange={setFilter('category')} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.name} value={c.name}>{c.icon} {c.name}</option>
          ))}
        </select>

        <input type="date" className="input" style={{ width: 'auto' }} value={filters.from} onChange={setFilter('from')} aria-label="From date" />
        <input type="date" className="input" style={{ width: 'auto' }} value={filters.to} onChange={setFilter('to')} aria-label="To date" />

        <select
          className="select"
          style={{ width: 'auto', minWidth: 150 }}
          value={`${filters.sort}-${filters.order}`}
          onChange={(e) => {
            const [sort, order] = e.target.value.split('-');
            setFilters((f) => ({ ...f, sort, order }));
          }}
          aria-label="Sort order"
        >
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="amount-desc">Amount: high → low</option>
          <option value="amount-asc">Amount: low → high</option>
        </select>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setFilters(EMPTY)}
          disabled={!hasFilters}
        >
          Clear filters
        </button>
      </div>

      {error && <div className="form-alert mb-3">⚠️ {error}</div>}

      <div className="table-summary">
        <span>
          Showing {expenses.length} of {pagination?.total ?? 0} expense{pagination?.total === 1 ? '' : 's'}
          {filteredTotal && (
            <>
              {' '}· filtered total <strong style={{ color: 'var(--text)' }}>{formatCurrency(filteredTotal.total)}</strong>
            </>
          )}
        </span>
        {loading && (
          <span className="row" style={{ gap: 8 }}>
            <Spinner /> Loading…
          </span>
        )}
      </div>

      <ExpenseTable
        expenses={expenses}
        loading={loading}
        sort={filters.sort}
        order={filters.order}
        onSort={toggleSort}
        onEdit={(exp) => {
          setEditing(exp);
          setEditOpen(true);
        }}
        onDelete={setDeleting}
      />

      <Pagination pagination={pagination} onPageChange={setPage} />

      <ExpenseFormModal
        open={editOpen}
        expense={editing}
        onClose={() => setEditOpen(false)}
        onSaved={load}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this expense?"
        message={`“${deleting?.title}” (${formatCurrency(deleting?.amount || 0)}) will be permanently removed. This cannot be undone.`}
        loading={deleteLoading}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
