import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../utils/api';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  // Client-side filters (combined without triggering a new API call)
  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let ignore = false;

    const fetchMyAppointments = async () => {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(`${API_BASE_URL}/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }

        if (!res.ok) {
          throw new Error('Failed to fetch appointments');
        }

        const data = await res.json();
        if (!ignore) {
          setAppointments(data.appointments || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchMyAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    setActionError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await fetch(`${API_BASE_URL}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setActionError(data.message || 'Unable to cancel appointment.');
        return;
      }

      // Update only this appointment in state from the server response (no full re-fetch)
      const updatedAppointment = data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updatedAppointment._id ? updatedAppointment : item))
      );
    } catch {
      setActionError('Network error while cancelling appointment.');
    }
  };

  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;
  const hasActiveFilter = statusFilter !== 'All' || visitTypeFilter !== 'All';

  return (
    <section className="page-container">
      <div className="page-header row-between">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">
            View your scheduled visits, filter by status or consultation mode, and manage bookings.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book Appointment
        </Link>
      </div>

      {!loading && !error && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Total Bookings</span>
            <span className="stat-value">{appointments.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Upcoming (Booked)</span>
            <span className="stat-value blue">{bookedCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed</span>
            <span className="stat-value green">{completedCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Video Visits</span>
            <span className="stat-value teal">{videoCount}</span>
          </div>
        </div>
      )}

      <div className="filters-bar card">
        <div className="filter-group">
          <label htmlFor="statusFilter">Filter by Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All Statuses' : opt}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="visitTypeFilter">Filter by Visit Type</label>
          <select
            id="visitTypeFilter"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            {VISIT_TYPE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All Visit Types' : opt}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-summary">
          <span>
            Showing <strong>{filteredAppointments.length}</strong> of{' '}
            <strong>{appointments.length}</strong>
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading ? (
        <div className="loading-state card">
          <div className="spinner" />
          <span>Loading your appointments...</span>
        </div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state card">
          <strong>No appointments found</strong>
          <p className="muted-text" style={{ margin: 0 }}>
            {hasActiveFilter
              ? 'Try clearing your status or visit-type filters.'
              : 'You have not booked any appointments yet.'}
          </p>
          <Link to="/book" className="btn btn-primary btn-sm">
            Book Your First Appointment
          </Link>
        </div>
      ) : (
        <div className="appointments-grid">
          {filteredAppointments.map((apt) => (
            <AppointmentCard
              key={apt._id}
              appointmentNo={apt.appointmentNo}
              doctorName={apt.doctorId?.name || 'Unknown Doctor'}
              date={apt.date}
              timeSlot={apt.timeSlot}
              visitType={apt.visitType}
              status={apt.status}
              fee={apt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
