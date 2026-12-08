import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');
  const initial = (user?.name || 'U').trim().charAt(0).toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}
          className="brand"
        >
          <span className="brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span>
            Medi<span className="brand-accent">Slot</span>
          </span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Login
            </Link>
          )}

          {token && role === 'patient' && (
            <>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-pill">
              <span className="user-avatar" aria-hidden="true">{initial}</span>
              <span>{user?.name || 'User'}</span>
              <span className="role-chip">{role}</span>
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
