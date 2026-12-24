import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { validateRegister } from '../utils/validators.js';
import { errorMessage } from '../services/api.js';
import { Spinner } from '../components/Loader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function RegisterPage() {
  useDocumentTitle('Create account');
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((err) => ({ ...err, [key]: undefined }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validateRegister(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).some((k) => nextErrors[k])) return;

    setSubmitting(true);
    try {
      const user = await register(values.name.trim(), values.email.trim(), values.password);
      toast.success(`Account created — welcome, ${user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, 'Unable to create the account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1>Create your account</h1>
      <p className="auth-sub">Start tracking your expenses in under a minute.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className="form-alert" role="alert">
            <span aria-hidden="true">⚠️</span> {serverError}
          </div>
        )}

        <div className="field">
          <label htmlFor="reg-name">Full name</label>
          <input
            id="reg-name"
            className={`input ${errors.name ? 'invalid' : ''}`}
            placeholder="e.g. Priya Sharma"
            autoComplete="name"
            value={values.name}
            onChange={set('name')}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            className={`input ${errors.email ? 'invalid' : ''}`}
            placeholder="you@example.com"
            autoComplete="email"
            value={values.email}
            onChange={set('email')}
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="field">
          <label htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            type="password"
            className={`input ${errors.password ? 'invalid' : ''}`}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            value={values.password}
            onChange={set('password')}
          />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>

        <div className="field">
          <label htmlFor="reg-confirm">Confirm password</label>
          <input
            id="reg-confirm"
            type="password"
            className={`input ${errors.confirm ? 'invalid' : ''}`}
            placeholder="Repeat your password"
            autoComplete="new-password"
            value={values.confirm}
            onChange={set('confirm')}
          />
          {errors.confirm && <span className="field-error">{errors.confirm}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
          {submitting && <Spinner />} Create account
        </button>
      </form>

      <p className="auth-alt">
        Already registered? <Link to="/login">Log in</Link>
      </p>
    </>
  );
}
