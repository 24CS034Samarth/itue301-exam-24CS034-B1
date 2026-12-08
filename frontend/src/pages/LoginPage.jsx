import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { API_BASE_URL, apiUrl } from '../utils/api.js';

/**
 * Authentication page connected to POST /api/v1/auth/login and POST /api/v1/auth/register.
 */
export default function LoginPage() {
  const { user, token, role, login, logout } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const authenticateUser = async (userEmail, userPassword) => {
    const response = await fetch(apiUrl('/api/v1/auth/login'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: userEmail,
        password: userPassword,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.token) {
      throw new Error(data?.message || 'Invalid email or password.');
    }

    const userRole = data.user?.role || 'patient';
    login({
      user: data.user,
      token: data.token,
      role: userRole,
    });

    navigate(userRole === 'doctor' ? '/doctor' : '/book');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError('');

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (mode === 'register') {
      if (!trimmedName) {
        setError('Please enter your full name.');
        return;
      }
      if (!/^\d{10}$/.test(trimmedPhone)) {
        setError('Phone number must be a valid 10-digit number.');
        return;
      }
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'register') {
        const regResponse = await fetch(apiUrl('/api/v1/auth/register'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: trimmedName,
            email: trimmedEmail,
            password,
            phone: trimmedPhone,
          }),
        });

        const regData = await regResponse.json().catch(() => ({}));
        if (!regResponse.ok) {
          const message =
            Array.isArray(regData?.errors) && regData.errors.length > 0
              ? regData.errors.join(', ')
              : regData?.message || 'Registration failed.';
          throw new Error(message);
        }
      }

      await authenticateUser(trimmedEmail, password);
    } catch (err) {
      setError(err.message || 'Unable to connect to authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-layout">
      <div className="auth-hero">
        <span className="pill-tag">MediSlot Clinic Portal</span>
        <h1>Seamless Clinic Appointment Scheduling</h1>
        <p className="auth-hero__subtitle">
          Book in-person or video consultations with clinic specialists, track live visit
          statuses, and manage consultation queues from one unified portal.
        </p>

        <ul className="auth-highlights">
          <li>
            <strong>Instant Slot Selection</strong>
            <span>Morning clinic slots from 09:00 to 12:30</span>
          </li>
          <li>
            <strong>20% Savings on Video Visits</strong>
            <span>Transparent fee calculation before you confirm</span>
          </li>
          <li>
            <strong>Role-Aware Access</strong>
            <span>Dedicated views for patients and attending doctors</span>
          </li>
        </ul>

        <p className="api-hint">
          API Target: <code>{API_BASE_URL}</code>
        </p>
      </div>

      <div className="card auth-card">
        {token ? (
          <div className="session-summary">
            <span className="pill-tag">Active Session</span>
            <h2>Welcome back, {user?.name || user?.email}</h2>
            <p className="muted-text">
              Signed in as <strong>{role || 'patient'}</strong>. Your session is persisted
              across refreshes.
            </p>
            <div className="session-summary__actions">
              <Link to="/book" className="btn btn--primary">
                Book Appointment
              </Link>
              <Link to="/my-appointments" className="btn btn--secondary">
                My Appointments
              </Link>
              {role === 'doctor' && (
                <Link to="/doctor" className="btn btn--secondary">
                  Doctor Panel
                </Link>
              )}
              <button type="button" className="btn btn--ghost" onClick={logout}>
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tabs__btn ${mode === 'login' ? 'auth-tabs__btn--active' : ''}`}
                onClick={() => handleModeSwitch('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`auth-tabs__btn ${mode === 'register' ? 'auth-tabs__btn--active' : ''}`}
                onClick={() => handleModeSwitch('register')}
              >
                Create Account
              </button>
            </div>

            <form className="form" onSubmit={handleSubmit} noValidate>
              <h2>{mode === 'login' ? 'Sign in to MediSlot' : 'Register a Patient Account'}</h2>
              <p className="muted-text">
                {mode === 'login'
                  ? 'Access appointment booking and visit tracking.'
                  : 'Create your clinic account to book consultations.'}
              </p>

              {error && (
                <div className="alert alert--error" role="alert">
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <>
                  <div className="form-group">
                    <label htmlFor="auth-name">Full Name</label>
                    <input
                      id="auth-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aarav Patel"
                      autoComplete="name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="auth-phone">Phone Number (10 digits)</label>
                    <input
                      id="auth-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 9876543210"
                      autoComplete="tel"
                      required
                    />
                  </div>
                </>
              )}

              <div className="form-group">
                <label htmlFor="auth-email">Email Address</label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="auth-password">Password</label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn--primary btn--full"
                disabled={submitting}
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in…'
                    : 'Creating account…'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
