import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// One form for both Login and Register. `mode` is 'login' or 'register'.
export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [sending, setSending] = useState(false);

  const set = (field) => (e) => setValues({ ...values, [field]: e.target.value });

  function validate() {
    const found = {};
    if (isRegister && values.name.trim().length < 2)
      found.name = 'Name must be at least 2 characters';
    if (!EMAIL_PATTERN.test(values.email)) found.email = 'Enter a valid email address';
    if (values.password.length < 8) found.password = 'Password must be at least 8 characters';
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSending(true);
    setServerError('');
    try {
      if (isRegister) await register(values.name.trim(), values.email, values.password);
      else await login(values.email, values.password);
      navigate('/');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="mb-4 text-center text-2xl font-bold text-indigo-700">IncidentBoard</h1>
      <form onSubmit={handleSubmit} className="card space-y-4" noValidate>
        <h2 className="text-lg font-semibold">{isRegister ? 'Create account' : 'Log in'}</h2>
        {serverError && (
          <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">
            {serverError}
          </p>
        )}
        {isRegister && (
          <div>
            <label className="label" htmlFor="name">
              Name
            </label>
            <input id="name" className="input" value={values.name} onChange={set('name')} />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            className="input"
            value={values.email}
            onChange={set('email')}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="input"
            value={values.password}
            onChange={set('password')}
          />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <button className="btn w-full" disabled={sending}>
          {sending ? 'Please wait...' : isRegister ? 'Register' : 'Log in'}
        </button>
        <p className="text-center text-sm">
          {isRegister ? (
            <Link to="/login">Already have an account? Log in</Link>
          ) : (
            <Link to="/register">Need an account? Register</Link>
          )}
        </p>
      </form>
      {!isRegister && (
        <p className="mt-4 text-center text-xs text-slate-500">
          Demo: admin@demo.com or riya@demo.com, password <code>password123</code>
        </p>
      )}
    </div>
  );
}
