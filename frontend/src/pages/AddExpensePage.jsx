import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import ExpenseForm from '../components/ExpenseForm.jsx';
import expenseService from '../services/expenseService.js';
import { errorMessage } from '../services/api.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

/** Full-page form for recording a new expense. */
export default function AddExpensePage() {
  useDocumentTitle('Add expense');
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      await expenseService.create(payload);
      toast.success('Expense added');
      navigate('/expenses');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-in" style={{ maxWidth: 620, margin: '0 auto' }}>
      <div className="page-head">
        <div>
          <h1>Add expense</h1>
          <p>Record a new spending entry. It will appear on your dashboard instantly.</p>
        </div>
        <Link to="/expenses" className="btn btn-outline btn-sm">← Back to history</Link>
      </div>

      <div className="card card-pad">
        <ExpenseForm onSubmit={handleSubmit} submitting={submitting} submitLabel="Add expense" />
      </div>
    </div>
  );
}
