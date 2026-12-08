import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ALLOWED_TIME_SLOTS, API_BASE_URL } from '../utils/api';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(yyyyMmDd) {
  if (!yyyyMmDd || !yyyyMmDd.includes('-')) return '—';
  const [y, m, d] = yyyyMmDd.split('-');
  return `${d}/${m}/${y}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled form inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let ignore = false;

    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      setDoctorsError('');
      try {
        const res = await fetch(`${API_BASE_URL}/doctors`);
        if (!res.ok) {
          throw new Error('Failed to load doctors list');
        }
        const data = await res.json();
        if (!ignore) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch {
        if (!ignore) {
          setDoctorsError('Unable to load doctors. Please try again later.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    };

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee during render (never stored in separate state!)
  const selectedDoctor = doctors.find((d) => d._id === doctorId) || null;
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;
  const discountAmount =
    selectedDoctor && payableFee !== null
      ? selectedDoctor.consultationFee - payableFee
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.message || 'Could not book appointment.');
        return;
      }

      setBookedAppointmentNo(data.appointment?.appointmentNo || 'Confirmed');
    } catch {
      setErrorMessage('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const docInitials = selectedDoctor
    ? selectedDoctor.name
        .replace(/^Dr\.\s*/i, '')
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'DR';

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p className="subtitle">
          Select a specialist, date, time slot, and visit mode with instant fee calculation.
        </p>
      </div>

      {loadingDoctors ? (
        <div className="loading-state card">
          <div className="spinner" />
          <span>Loading available specialists...</span>
        </div>
      ) : doctorsError ? (
        <div className="alert alert-error">{doctorsError}</div>
      ) : (
        <div className="booking-layout">
          <div className="card">
            <h2>Appointment Details</h2>
            <p className="muted-text" style={{ marginBottom: '1.15rem' }}>
              All fields are validated in real time and protected against double-booking.
            </p>

            <form onSubmit={handleSubmit} className="form-stack">
              {errorMessage && <div className="alert alert-error">{errorMessage}</div>}

              {bookedAppointmentNo && (
                <div className="alert alert-success">
                  <strong>Appointment Confirmed!</strong> Booking ID:{' '}
                  <code>{bookedAppointmentNo}</code>.{' '}
                  <Link to="/my-appointments" className="inline-link">
                    View My Appointments →
                  </Link>
                </div>
              )}

              <div className="form-group">
                <label htmlFor="doctor">Select Specialist Doctor</label>
                <select
                  id="doctor"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  <option value="">-- Choose a doctor --</option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="date">Appointment Date</label>
                  <input
                    id="date"
                    type="date"
                    min={getTodayDateString()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="timeSlot">Preferred Time Slot</label>
                  <select
                    id="timeSlot"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    required
                  >
                    {ALLOWED_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Consultation Mode (Visit Type)</label>
                <div className="visit-type-grid">
                  <label className={`visit-option ${visitType === 'in-person' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="visitType"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <div className="visit-option-header">
                      <span className="visit-option-title">In-Person Visit</span>
                    </div>
                    <span className="visit-option-desc">
                      Visit MediSlot clinic directly (standard consultation fee)
                    </span>
                  </label>

                  <label className={`visit-option ${visitType === 'video' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <div className="visit-option-header">
                      <span className="visit-option-title">Video Consultation</span>
                      <span className="save-badge">SAVE 20%</span>
                    </div>
                    <span className="visit-option-desc">
                      Consult online from home at 80% of consultation fee
                    </span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={submitting || !doctorId}
              >
                {submitting ? 'Confirming Your Slot...' : 'Book Appointment'}
              </button>
            </form>
          </div>

          <aside className="card summary-card">
            <h2>Booking Summary</h2>
            <p className="muted-text">Live fee preview updates automatically.</p>

            {selectedDoctor ? (
              <div className="summary-doctor-box">
                <div className="doctor-avatar">{docInitials}</div>
                <div>
                  <strong>{selectedDoctor.name}</strong>
                  <div className="muted-text">{selectedDoctor.specialization}</div>
                  <span
                    className={`availability-badge ${selectedDoctor.isAvailable ? 'open' : 'closed'}`}
                  >
                    {selectedDoctor.isAvailable ? 'Available' : 'Currently Unavailable'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="summary-doctor-box">
                <span className="muted-text">Select a doctor to see consultation fee.</span>
              </div>
            )}

            <div className="summary-rows">
              <div className="summary-row">
                <span>Date</span>
                <strong>{formatDisplayDate(date)}</strong>
              </div>
              <div className="summary-row">
                <span>Time Slot</span>
                <strong>{timeSlot}</strong>
              </div>
              <div className="summary-row">
                <span>Visit Type</span>
                <strong className="capitalize">{visitType}</strong>
              </div>
              <div className="summary-row">
                <span>Consultation fee</span>
                <strong>₹{selectedDoctor ? selectedDoctor.consultationFee : '—'}</strong>
              </div>
              {discountAmount > 0 && (
                <div className="summary-row">
                  <span>Video Discount (20%)</span>
                  <span className="discount-text">- ₹{discountAmount}</span>
                </div>
              )}
            </div>

            <div className="fee-banner">
              <div className="fee-banner-row">
                <span className="fee-banner-label">
                  Payable fee: ₹{payableFee !== null ? payableFee : '—'}
                </span>
              </div>
              <span className="fee-note">
                {selectedDoctor && visitType === 'video'
                  ? `80% video rate applied (₹${selectedDoctor.consultationFee} → ₹${payableFee})`
                  : 'Final payable fee is verified securely on the server.'}
              </span>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
