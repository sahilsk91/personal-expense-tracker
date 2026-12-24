import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal.jsx';
import ExpenseForm from './ExpenseForm.jsx';
import expenseService from '../services/expenseService.js';
import { errorMessage } from '../services/api.js';

/** Modal wrapper around ExpenseForm for quick add / inline edit. */
export default function ExpenseFormModal({ open, expense, onClose, onSaved }) {
  const [submitting, setSubmitting] = useState(false);
  const isEdit = Boolean(expense?._id);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    try {
      const res = isEdit
        ? await expenseService.update(expense._id, payload)
        : await expenseService.create(payload);
      toast.success(isEdit ? 'Expense updated' : 'Expense added');
      onSaved(res.data.expense);
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={submitting ? () => {} : onClose}
      title={isEdit ? 'Edit expense' : 'Add expense'}
      description={isEdit ? 'Update the details and save your changes.' : 'Record a new spending entry.'}
    >
      <ExpenseForm
        key={expense?._id || 'new'}
        initial={expense}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel={isEdit ? 'Update expense' : 'Add expense'}
      />
    </Modal>
  );
}
