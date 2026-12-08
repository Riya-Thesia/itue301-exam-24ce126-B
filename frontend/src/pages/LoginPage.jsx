import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../utils/api';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  const fillDemo = (demoEmail, demoPass) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'register') {
        const res = await fetch(`${API_BASE_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, phone }),
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || 'Registration failed.');
          return;
        }

        setSuccessMsg('Registration successful! Please log in with your credentials.');
        setMode('login');
        setPassword('');
      } else {
        const res = await fetch(`${API_BASE_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || 'Invalid email or password.');
          return;
        }

        login(data.user, data.token);
        if (data.user?.role === 'doctor') {
          navigate('/doctor');
        } else {
          navigate('/my-appointments');
        }
      }
    } catch {
      setError('Unable to reach MediSlot server. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-wrapper">
      <div className="auth-hero">
        <div>
          <div className="hero-badge">Multi-Speciality Clinic Portal</div>
          <h1>Smarter Clinic Appointments, Zero Double-Bookings.</h1>
          <p>
            Book confirmed specialist slots online, save 20% on video consultations, and track your
            visit status in real time.
          </p>

          <ul className="hero-features">
            <li>
              <span className="hero-check">✓</span>
              Conflict-free slot scheduling with instant confirmation
            </li>
            <li>
              <span className="hero-check">✓</span>
              Live payable fee calculation (20% off video visits)
            </li>
            <li>
              <span className="hero-check">✓</span>
              Real-time visit tracking from booking to completion
            </li>
            <li>
              <span className="hero-check">✓</span>
              Dedicated Doctor Panel for live clinic workflow updates
            </li>
          </ul>
        </div>

        <div className="hero-footer-note">
          MediSlot Clinic · Open 09:00 AM – 12:30 PM · In-Person &amp; Video Visits
        </div>
      </div>

      <div className="card auth-card">
        <h2 className="auth-card-title">
          {mode === 'login' ? 'Welcome Back' : 'Create Patient Account'}
        </h2>
        <p className="auth-card-sub">
          {mode === 'login'
            ? 'Sign in with your MediSlot account to continue.'
            : 'Register in seconds to start booking appointments.'}
        </p>

        <div className="tab-group">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
              setSuccessMsg('');
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
              setSuccessMsg('');
            }}
          >
            Register Patient
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <div className="form-group">
                <label htmlFor="name">Full Name</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Riya Shah"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone Number (10 digits)</label>
                <input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  pattern="\d{10}"
                  title="Enter a 10-digit mobile number"
                  required
                />
              </div>
            </>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@medislot.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password (min 6 chars)"
              minLength={6}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="demo-box">
          <strong>Quick Fill Demo Accounts:</strong>
          <div className="demo-actions">
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('patient@medislot.com', 'patient123')}
            >
              Fill Patient Demo
            </button>
            <button
              type="button"
              className="demo-chip"
              onClick={() => fillDemo('doctor@medislot.com', 'doctor123')}
            >
              Fill Doctor Demo
            </button>
          </div>
          <div>
            Patient: <code>patient@medislot.com</code> / <code>patient123</code>
            <br />
            Doctor: <code>doctor@medislot.com</code> / <code>doctor123</code>
          </div>
        </div>
      </div>
    </section>
  );
}
