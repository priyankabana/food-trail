import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Field from '../components/Field.jsx';
import GoogleButton from '../components/GoogleButton.jsx';
import { fieldError } from '../utils.js';

// One page for both "Log in" and "Sign up"; mode decides which one.
export default function AuthPage({ mode }) {
  const isSignUp = mode === 'register';
  const { user, login, register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isSignUp) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  // Works for both pages: a new Google user gets an account, a known one is logged in
  async function handleGoogle(credential) {
    setError(null);
    try {
      await loginWithGoogle(credential);
      navigate('/');
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-intro">
        <h1>
          Eat more.
          <br />
          <span className="accent">Travel less.</span>
        </h1>
        <p>
          Save the food spots you want to try. Food Trail finds the shortest way to visit them all and warns
          you before you reach a place that is closed.
        </p>
        <ul className="auth-points">
          <li>🗺️ Add spots by searching or tapping the map</li>
          <li>🧭 One tap plans the shortest route</li>
          <li>⏰ See when you will reach each place</li>
        </ul>
      </section>

      <form className="card auth-card form" onSubmit={handleSubmit}>
        <h2>{isSignUp ? 'Create your account' : 'Welcome back'}</h2>

        {isSignUp && (
          <Field label="Name" error={fieldError(error, 'name')}>
            <input
              name="name"
              value={form.name}
              onChange={update}
              required
              minLength={2}
              autoComplete="name"
            />
          </Field>
        )}
        <Field label="Email" error={fieldError(error, 'email')}>
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={update}
            required
            autoComplete="email"
          />
        </Field>
        <Field label="Password" error={fieldError(error, 'password')}>
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            required
            minLength={isSignUp ? 8 : undefined}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />
        </Field>

        {error && !error.details.length && <p className="notice notice-error">{error.message}</p>}

        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Please wait…' : isSignUp ? 'Sign up' : 'Log in'}
        </button>

        <GoogleButton onCredential={handleGoogle} onError={(message) => setError({ message, details: [] })} />
        <p className="muted small center">
          By continuing you agree to the <Link to="/terms">Terms</Link> and{' '}
          <Link to="/privacy">Privacy policy</Link>.
        </p>

        <p className="muted small center">
          {isSignUp ? 'Already have an account? ' : 'New here? '}
          <Link to={isSignUp ? '/login' : '/register'}>{isSignUp ? 'Log in' : 'Create an account'}</Link>
        </p>
        {!isSignUp && (
          <p className="hint">
            Just looking? Use the demo account: <strong>demo@foodtrail.app</strong> /{' '}
            <strong>demo1234</strong>
          </p>
        )}
      </form>
    </div>
  );
}
