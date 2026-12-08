import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Primary navigation bar using React Router Link components.
 */
export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) =>
    location.pathname === path ? 'navbar__link navbar__link--active' : 'navbar__link';

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to={token ? '/book' : '/'} className="navbar__brand">
          <span className="navbar__logo" aria-hidden="true">
            +
          </span>
          <span className="navbar__brand-text">
            <strong>MediSlot</strong>
            <small>Clinic Booking</small>
          </span>
        </Link>

        <nav className="navbar__nav" aria-label="Main navigation">
          {!token ? (
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
          ) : (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
              {role === 'doctor' && (
                <Link to="/doctor" className={isActive('/doctor')}>
                  Doctor Panel
                </Link>
              )}
            </>
          )}
        </nav>

        {token && (
          <div className="navbar__user">
            <span className="navbar__user-info">
              <span className="navbar__user-name">
                {user?.name || user?.email || 'Authenticated User'}
              </span>
              {role && <span className="navbar__role-pill">{role}</span>}
            </span>
            <button type="button" className="btn btn--ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
