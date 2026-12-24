import CategoryBadge from './CategoryBadge.jsx';
import EmptyState from './EmptyState.jsx';
import { Spinner } from './Loader.jsx';
import { formatCurrency, formatDate } from '../utils/format.js';

/** Expense records table with sortable headers and row actions. */
export default function ExpenseTable({ expenses, loading, sort, order, onSort, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="table-wrap" style={{ padding: 0 }}>
        <div style={{ padding: '10px 0' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 46, margin: '10px 16px' }} />
          ))}
          <div className="row" style={{ justifyContent: 'center', padding: '4px 0 14px' }}>
            <Spinner />
          </div>
        </div>
      </div>
    );
  }

  if (!expenses?.length) {
    return (
      <div className="card">
        <EmptyState
          icon="🧾"
          title="No expenses found"
          description="Try adjusting the search or filters, or add your first expense to get started."
        />
      </div>
    );
  }

  const sortIcon = (field) => (sort === field ? (order === 'asc' ? ' ↑' : ' ↓') : '');

  return (
    <div className="table-wrap card">
      <table className="data-table">
        <thead>
          <tr>
            <th className="th-sortable" onClick={() => onSort('date')}>
              Date{sortIcon('date')}
            </th>
            <th>Title</th>
            <th>Category</th>
            <th className="th-sortable" onClick={() => onSort('amount')}>
              Amount{sortIcon('amount')}
            </th>
            <th>Note</th>
            <th style={{ textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((exp) => (
            <tr key={exp._id}>
              <td className="text-secondary" style={{ whiteSpace: 'nowrap' }}>
                {formatDate(exp.date)}
              </td>
              <td>
                <div className="title-cell" title={exp.title}>
                  {exp.title}
                </div>
              </td>
              <td>
                <CategoryBadge category={exp.category} />
              </td>
              <td className="amount-cell">{formatCurrency(exp.amount)}</td>
              <td>
                <div className="note-cell" title={exp.note}>
                  {exp.note || '—'}
                </div>
              </td>
              <td className="actions-cell">
                <button type="button" className="btn-icon" onClick={() => onEdit(exp)} title="Edit" aria-label={`Edit ${exp.title}`}>
                  ✏️
                </button>
                <button
                  type="button"
                  className="btn-icon danger"
                  onClick={() => onDelete(exp)}
                  title="Delete"
                  aria-label={`Delete ${exp.title}`}
                >
                  🗑️
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
