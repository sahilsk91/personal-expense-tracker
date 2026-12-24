import { useState } from 'react';
import { CATEGORIES } from '../utils/categories.js';
import { validateExpense } from '../utils/validators.js';
import { todayISO } from '../utils/format.js';
import { Spinner } from './Loader.jsx';

const EMPTY = { title: '', amount: '', category: '', date: todayISO(), note: '' };

/** Add/edit expense form with client-side validation. Used by page and modal. */
export default function ExpenseForm({ initial, onSubmit, submitting = false, submitLabel = 'Save expense' }) {
  const [values, setValues] = useState(() =>
    initial
      ? {
          title: initial.title || '',
          amount: initial.amount ?? '',
          category: initial.category || '',
          date: initial.date ? new Date(initial.date).toISOString().slice(0, 10) : todayISO(),
          note: initial.note || ''
        }
      : EMPTY
  );
  const [errors, setErrors] = useState({});

  const set = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((err) => (err[key] ? { ...err, [key]: undefined } : err));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateExpense(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).some((k) => nextErrors[k])) return;

    await onSubmit({
      title: values.title.trim(),
      amount: Number(values.amount),
      category: values.category,
      date: new Date(`${values.date}T00:00:00`).toISOString(),
      note: (values.note || '').trim()
    });
  };

  return (
    <form className="stack" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="exp-title">Title *</label>
        <input
          id="exp-title"
          className={`input ${errors.title ? 'invalid' : ''}`}
          placeholder="e.g. Lunch at campus canteen"
          value={values.title}
          onChange={set('title')}
          maxLength={120}
        />
        {errors.title && <span className="field-error">{errors.title}</span>}
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor="exp-amount">Amount *</label>
          <input
            id="exp-amount"
            className={`input ${errors.amount ? 'invalid' : ''}`}
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            placeholder="0.00"
            value={values.amount}
            onChange={set('amount')}
          />
          {errors.amount && <span className="field-error">{errors.amount}</span>}
        </div>

        <div className="field">
          <label htmlFor="exp-date">Date *</label>
          <input
            id="exp-date"
            className={`input ${errors.date ? 'invalid' : ''}`}
            type="date"
            value={values.date}
            onChange={set('date')}
          />
          {errors.date && <span className="field-error">{errors.date}</span>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="exp-category">Category *</label>
        <select
          id="exp-category"
          className={`select ${errors.category ? 'invalid' : ''}`}
          value={values.category}
          onChange={set('category')}
        >
          <option value="">Choose a category…</option>
          {CATEGORIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        {errors.category && <span className="field-error">{errors.category}</span>}
      </div>

      <div className="field">
        <label htmlFor="exp-note">Note (optional)</label>
        <textarea
          id="exp-note"
          className={`textarea ${errors.note ? 'invalid' : ''}`}
          placeholder="Add a short note…"
          value={values.note}
          onChange={set('note')}
          maxLength={500}
        />
        {errors.note && <span className="field-error">{errors.note}</span>}
      </div>

      <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
        {submitting && <Spinner />}
        {submitLabel}
      </button>
    </form>
  );
}
