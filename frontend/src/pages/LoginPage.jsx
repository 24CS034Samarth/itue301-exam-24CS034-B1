import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

/**
 * Authentication page supporting Sign In and Patient/Doctor Registration views.
 * In Task 1, submitting creates a local session in AuthContext (persisted via localStorage)
 * until Task 2 connects the backend auth endpoints at VITE_API_URL.
 */
export default function LoginPage() {
  const { user, token, role, login, logout } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('patient');
  const [error, setError] = useState('');

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'register' && !trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const displayName =
      mode === 'register'
        ? trimmedName
        : trimmedEmail.split('@')[0].replace(/[._-]+/g, ' ');

    login({
      user: {
        name: displayName,
        email: trimmedEmail,
        role: selectedRole,
      },
      token: `task1-session-${Date.now()}`,
      role: selectedRole,
    });

    navigate(selectedRole === 'doctor' ? '/doctor' : '/book');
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
          API Target: <code>{API_BASE_URL || 'VITE_API_URL not configured (Task 2)'}</code>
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
              <h2>{mode === 'login' ? 'Sign in to MediSlot' : 'Register a MediSlot Account'}</h2>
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

              <div className="form-group">
                <label htmlFor="auth-role">Portal Role</label>
                <select
                  id="auth-role"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                </select>
                <small className="field-help">
                  Task 1 local session preview — backend authentication connects in Task 2.
                </small>
              </div>

              <button type="submit" className="btn btn--primary btn--full">
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
