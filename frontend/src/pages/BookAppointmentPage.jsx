import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayISODate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Appointment booking page with controlled form fields and live payable fee calculation.
 * Doctor data is loaded from GET /api/v1/doctors using VITE_API_URL.
 */
export default function BookAppointmentPage() {
  const { token } = useAuth();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISODate);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [formFeedback, setFormFeedback] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorsError('');

      try {
        const response = await fetch(`${API_BASE_URL}/api/v1/doctors`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Unable to fetch doctors (HTTP ${response.status}).`);
        }

        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Backend API is not connected yet.');
        }

        const payload = await response.json();
        const doctorList = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.doctors)
            ? payload.doctors
            : Array.isArray(payload?.data)
              ? payload.data
              : [];

        setDoctors(doctorList);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setDoctors([]);
          setDoctorsError(
            'Doctor list could not be loaded yet. Connect GET /api/v1/doctors via VITE_API_URL in Task 2.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();

    return () => {
      controller.abort();
    };
  }, [token]);

  // Calculate payable fee directly during render from selected doctor and visit type.
  const selectedDoctor =
    doctors.find((doc) => String(doc._id ?? doc.id) === String(selectedDoctorId)) ?? null;

  const baseFee =
    selectedDoctor && typeof selectedDoctor.consultationFee === 'number'
      ? selectedDoctor.consultationFee
      : selectedDoctor?.consultationFee
        ? Number(selectedDoctor.consultationFee)
        : null;

  const payableFee =
    baseFee !== null && !Number.isNaN(baseFee)
      ? visitType === 'video'
        ? Math.round(baseFee * 0.8)
        : baseFee
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormFeedback(null);

    if (!selectedDoctor) {
      setFormFeedback({
        type: 'error',
        message: 'Please select a doctor before confirming your appointment.',
      });
      return;
    }

    if (!date) {
      setFormFeedback({
        type: 'error',
        message: 'Please choose an appointment date.',
      });
      return;
    }

    if (!ALLOWED_TIME_SLOTS.includes(timeSlot)) {
      setFormFeedback({
        type: 'error',
        message: 'Please choose an allowed clinic time slot.',
      });
      return;
    }

    setFormFeedback({
      type: 'info',
      message: `Booking payload prepared for ${selectedDoctor.name} on ${date} at ${timeSlot} (${visitType}, ₹${payableFee}). API submission will be connected in Task 2.`,
    });
  };

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="muted-text">
            Choose a specialist, preferred morning slot, and visit format.
          </p>
        </div>
      </div>

      <div className="booking-grid">
        <form className="card form booking-form" onSubmit={handleSubmit}>
          {formFeedback && (
            <div
              className={`alert ${formFeedback.type === 'error' ? 'alert--error' : 'alert--info'}`}
              role="status"
            >
              {formFeedback.message}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="doctor-select">Select Doctor</label>
            <select
              id="doctor-select"
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              disabled={loadingDoctors || doctors.length === 0}
              required
            >
              <option value="">
                {loadingDoctors
                  ? 'Loading doctors…'
                  : doctors.length === 0
                    ? 'No doctors available (API pending)'
                    : 'Choose a doctor'}
              </option>
              {doctors.map((doc) => {
                const docId = doc._id ?? doc.id;
                return (
                  <option key={docId} value={docId}>
                    {doc.name}
                    {doc.specialization ? ` — ${doc.specialization}` : ''} (₹
                    {doc.consultationFee})
                  </option>
                );
              })}
            </select>
            {doctorsError && <small className="field-help">{doctorsError}</small>}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="appointment-date">Appointment Date</label>
              <input
                id="appointment-date"
                type="date"
                min={getTodayISODate()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="appointment-slot">Time Slot</label>
              <select
                id="appointment-slot"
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
            <span className="field-label">Quick Slot Selector</span>
            <div className="slot-grid" role="group" aria-label="Available morning time slots">
              {ALLOWED_TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`slot-chip ${timeSlot === slot ? 'slot-chip--selected' : ''}`}
                  onClick={() => setTimeSlot(slot)}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <span className="field-label">Visit Type</span>
            <div className="visit-type-options">
              <label
                className={`visit-option ${visitType === 'in-person' ? 'visit-option--selected' : ''}`}
              >
                <input
                  type="radio"
                  name="visitType"
                  value="in-person"
                  checked={visitType === 'in-person'}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                <span>
                  <strong>In-Person Visit</strong>
                  <small>Standard clinic consultation fee</small>
                </span>
              </label>

              <label
                className={`visit-option ${visitType === 'video' ? 'visit-option--selected' : ''}`}
              >
                <input
                  type="radio"
                  name="visitType"
                  value="video"
                  checked={visitType === 'video'}
                  onChange={(e) => setVisitType(e.target.value)}
                />
                <span>
                  <strong>Video Consultation</strong>
                  <small>80% of consultation fee (20% off)</small>
                </span>
              </label>
            </div>
          </div>

          <button type="submit" className="btn btn--primary btn--full">
            Confirm Appointment
          </button>
        </form>

        <aside className="card fee-summary" aria-live="polite">
          <h2>Fee Summary</h2>
          <p className="muted-text">
            Payable amount updates automatically from the selected doctor and visit type.
          </p>

          <dl className="fee-summary__rows">
            <div className="fee-summary__row">
              <dt>Doctor</dt>
              <dd>{selectedDoctor ? selectedDoctor.name : 'Not selected'}</dd>
            </div>
            <div className="fee-summary__row">
              <dt>Date &amp; Slot</dt>
              <dd>{date ? `${date} • ${timeSlot}` : timeSlot}</dd>
            </div>
            <div className="fee-summary__row">
              <dt>Visit Type</dt>
              <dd>{visitType === 'video' ? 'Video (80% fee)' : 'In-Person (100% fee)'}</dd>
            </div>
            <div className="fee-summary__row">
              <dt>Consultation Fee</dt>
              <dd>{baseFee !== null ? `₹${baseFee.toLocaleString('en-IN')}` : '—'}</dd>
            </div>
            {visitType === 'video' && baseFee !== null && (
              <div className="fee-summary__row fee-summary__row--discount">
                <dt>Video Discount (20%)</dt>
                <dd>-₹{(baseFee - payableFee).toLocaleString('en-IN')}</dd>
              </div>
            )}
          </dl>

          <div className="fee-summary__total">
            <span>Payable Fee</span>
            <strong>
              {payableFee !== null ? `₹${payableFee.toLocaleString('en-IN')}` : 'Select a doctor'}
            </strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
