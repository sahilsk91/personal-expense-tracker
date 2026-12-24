import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { validateLogin } from '../utils/validators.js';
import { errorMessage } from '../services/api.js';
import { Spinner } from '../components/Loader.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function LoginPage() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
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
    const nextErrors = validateLogin(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).some((k) => nextErrors[k])) return;

    setSubmitting(true);
    try {
      const user = await login(values.email.trim(), values.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setServerError(errorMessage(err, 'Unable to log in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1>Welcome back</h1>
      <p className="auth-sub">Log in to continue tracking your expenses.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className="form-alert" role="alert">
            <span aria-hidden="true">⚠️</span> {serverError}
          </div>
        )}

        <div className="field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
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
          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            className={`input ${errors.password ? 'invalid' : ''}`}
            placeholder="••••••••"
            autoComplete="current-password"
            value={values.password}
            onChange={set('password')}
          />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
          {submitting && <Spinner />} Log in
        </button>
      </form>

      <p className="auth-alt">
        New here? <Link to="/register">Create an account</Link>
      </p>
      <p className="auth-alt mt-1 text-xs">
        Demo account after seeding: <strong>demo@demo.com</strong> / <strong>demo1234</strong>
      </p>
    </>
  );
}
