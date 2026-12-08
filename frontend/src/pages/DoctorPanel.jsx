import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../utils/api';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const STATUS_BADGE_STYLES = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8', borderColor: '#93c5fd', dotColor: '#2563eb' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#0f766e', borderColor: '#5eead4', dotColor: '#0d9488' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#c2410c', borderColor: '#fdba74', dotColor: '#ea580c' },
  completed: { backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#86efac', dotColor: '#16a34a' },
  cancelled: { backgroundColor: '#f1f5f9', color: '#475569', borderColor: '#cbd5e1', dotColor: '#64748b' },
};

function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
}

export default function DoctorPanel() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;

    let ignore = false;
    const loadPanelData = async () => {
      setLoading(true);
      setError('');
      try {
        const [docRes, aptRes] = await Promise.all([
          fetch(`${API_BASE_URL}/doctors`),
          fetch(`${API_BASE_URL}/appointments/my`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (aptRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const docData = await docRes.json();
        const aptData = await aptRes.json();

        if (!ignore) {
          setDoctors(docData.doctors || []);
          setAppointments(aptData.appointments || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load doctor workspace data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadPanelData();
    return () => {
      ignore = true;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update doctor availability.');
        return;
      }

      setDoctors((prev) =>
        prev.map((d) => (d._id === doctorId ? data.doctor : d))
      );
      setFeedback(`Updated availability for ${data.doctor.name} (cache invalidated).`);
    } catch {
      setError('Failed to update availability.');
    }
  };

  const handleAdvanceStatus = async (apt) => {
    const next = NEXT_STATUS[apt.status];
    if (!next) return;

    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/appointments/${apt._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update appointment status.');
        return;
      }

      setAppointments((prev) =>
        prev.map((item) =>
          item._id === apt._id ? { ...item, status: data.appointment.status } : item
        )
      );
      setFeedback(`Appointment ${apt.appointmentNo} moved to '${next}'.`);
    } catch {
      setError('Failed to update appointment status.');
    }
  };

  const bookedCount = appointments.filter((a) => a.status === 'booked').length;
  const activeCount = appointments.filter(
    (a) => a.status === 'checked-in' || a.status === 'in-consultation'
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="subtitle">
          Welcome, {user?.name || 'Doctor'} — manage your assigned patient queue and clinic availability.
        </p>
      </div>

      {!loading && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Assigned Total</span>
            <span className="stat-value">{appointments.length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Awaiting Check-In</span>
            <span className="stat-value blue">{bookedCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">In Progress</span>
            <span className="stat-value teal">{activeCount}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed</span>
            <span className="stat-value green">{completedCount}</span>
          </div>
        </div>
      )}

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state card">
          <div className="spinner" />
          <span>Loading doctor tools…</span>
        </div>
      ) : (
        <div className="doctor-grid">
          <div className="card">
            <h2>My Assigned Appointments</h2>
            <p className="muted-text">
              Move patients step-by-step: booked → checked-in → in-consultation → completed.
            </p>
            {appointments.length === 0 ? (
              <div className="empty-state">
                <strong>No appointments assigned yet</strong>
                <span className="muted-text">
                  New patient bookings assigned to you will appear here automatically.
                </span>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Appt No</th>
                      <th>Patient</th>
                      <th>Date</th>
                      <th>Slot</th>
                      <th>Visit</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((apt) => {
                      const next = NEXT_STATUS[apt.status];
                      const badge = STATUS_BADGE_STYLES[apt.status] || STATUS_BADGE_STYLES.booked;
                      return (
                        <tr key={apt._id}>
                          <td><span className="appointment-no">{apt.appointmentNo}</span></td>
                          <td>
                            <strong>{apt.patientId?.name || 'Patient'}</strong>
                            {apt.patientId?.phone && (
                              <div className="muted-text">{apt.patientId.phone}</div>
                            )}
                          </td>
                          <td>{formatDateDDMMYYYY(apt.date)}</td>
                          <td><strong>{apt.timeSlot}</strong></td>
                          <td>
                            {apt.visitType === 'video' ? (
                              <span className="video-tag">VIDEO</span>
                            ) : (
                              <span className="capitalize">{apt.visitType}</span>
                            )}
                          </td>
                          <td><strong>₹{apt.fee}</strong></td>
                          <td>
                            <span
                              className="status-pill"
                              style={{
                                backgroundColor: badge.backgroundColor,
                                color: badge.color,
                                borderColor: badge.borderColor,
                              }}
                            >
                              <span
                                className="status-dot"
                                style={{ backgroundColor: badge.dotColor }}
                              />
                              {apt.status}
                            </span>
                          </td>
                          <td>
                            {next ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(apt)}
                              >
                                Move to {next}
                              </button>
                            ) : (
                              <span className="muted-text">Done</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h2>Doctor Availability (Cache Invalidation)</h2>
            <p className="muted-text">
              Toggling availability calls PATCH /api/v1/doctors/:id and invalidates the node-cache entry.
            </p>
            <ul className="doctor-list">
              {doctors.map((doc) => (
                <li key={doc._id} className="doctor-list-item">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="muted-text">
                      {doc.specialization} · ₹{doc.consultationFee}
                    </div>
                    <span className={`availability-badge ${doc.isAvailable ? 'open' : 'closed'}`}>
                      {doc.isAvailable ? 'Available for Booking' : 'Unavailable'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${doc.isAvailable ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
