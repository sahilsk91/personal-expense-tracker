/** Client-side validation shared by the expense and budget forms. */

export const validateExpense = (values) => {
  const errors = {};
  const title = (values.title || '').trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < 2) errors.title = 'Title must be at least 2 characters';
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters';

  const amount = Number(values.amount);
  if (values.amount === '' || values.amount === null || values.amount === undefined) errors.amount = 'Amount is required';
  else if (!Number.isFinite(amount)) errors.amount = 'Amount must be a number';
  else if (amount <= 0) errors.amount = 'Amount must be greater than 0';

  if (!values.category) errors.category = 'Please choose a category';
  if (!values.date) errors.date = 'Date is required';
  else if (Number.isNaN(new Date(values.date).getTime())) errors.date = 'Date is not valid';

  if ((values.note || '').length > 500) errors.note = 'Note must be at most 500 characters';
  return errors;
};

export const validateRegister = (values) => {
  const errors = {};
  const name = (values.name || '').trim();
  if (!name) errors.name = 'Name is required';
  else if (name.length < 2) errors.name = 'Name must be at least 2 characters';

  const email = (values.email || '').trim();
  if (!email) errors.email = 'Email is required';
  else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email address';

  if (!values.password) errors.password = 'Password is required';
  else if (values.password.length < 6) errors.password = 'Password must be at least 6 characters';

  if (values.confirm !== undefined && values.confirm !== values.password) {
    errors.confirm = 'Passwords do not match';
  }
  return errors;
};

export const validateLogin = (values) => {
  const errors = {};
  const email = (values.email || '').trim();
  if (!email) errors.email = 'Email is required';
  else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Enter a valid email address';
  if (!values.password) errors.password = 'Password is required';
  return errors;
};
