import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiUrl } from '../utils/api.js';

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
 * Appointment booking page connected to GET /api/v1/doctors and POST /api/v1/appointments.
 * Payable fee is derived during render from selected doctor and visit type.
 */
export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISODate);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [formFeedback, setFormFeedback] = useState(null);

  const loadDoctors = useCallback(async (signal) => {
    try {
      const response = await fetch(apiUrl('/api/v1/doctors'), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal,
      });

      if (!response.ok) {
        throw new Error(`Unable to load doctors (HTTP ${response.status}).`);
      }

      const payload = await response.json();
      const doctorList = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.doctors)
          ? payload.doctors
          : [];

      setDoctors(doctorList);
      setDoctorsError('');
    } catch (err) {
      if (err.name !== 'AbortError') {
        setDoctors([]);
        setDoctorsError('Unable to load clinic doctors. Please try again.');
      }
    } finally {
      if (!signal?.aborted) {
        setLoadingDoctors(false);
      }
    }
  }, []);

  const fetchDoctors = useCallback(
    async (signal) => {
      setLoadingDoctors(true);
      setDoctorsError('');
      await loadDoctors(signal);
    },
    [loadDoctors]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadDoctors(controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadDoctors]);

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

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

    setSubmitting(true);

    try {
      // Never send fee from frontend; the server computes and persists the fee.
      const response = await fetch(apiUrl('/api/v1/appointments'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId: selectedDoctor._id ?? selectedDoctor.id,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setFormFeedback({
          type: 'error',
          message: data?.message || 'Could not complete appointment booking.',
        });
        if (response.status === 400) {
          fetchDoctors();
        }
        return;
      }

      const bookedNo = data?.appointment?.appointmentNo;
      setFormFeedback({
        type: 'success',
        appointmentNo: bookedNo,
        message: bookedNo
          ? `Appointment booked successfully! Appointment No: ${bookedNo}`
          : 'Appointment booked successfully!',
      });
    } catch {
      setFormFeedback({
        type: 'error',
        message: 'Network error while booking appointment. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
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

        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => fetchDoctors()}
          disabled={loadingDoctors}
        >
          {loadingDoctors ? 'Refreshing Doctors…' : 'Refresh Doctors'}
        </button>
      </div>

      <div className="card doctors-directory" aria-label="Clinic doctors">
        <div className="doctors-directory__header">
          <h2>Available Clinic Specialists</h2>
          {loadingDoctors && <span className="muted-text">Loading doctors…</span>}
        </div>

        {doctorsError && (
          <div className="alert alert--error" role="alert">
            {doctorsError}
          </div>
        )}

        {!loadingDoctors && !doctorsError && doctors.length === 0 && (
          <p className="muted-text">No doctors found in the directory.</p>
        )}

        {doctors.length > 0 && (
          <div className="doctors-directory__grid">
            {doctors.map((doc) => {
              const docId = doc._id ?? doc.id;
              const isSelected = String(docId) === String(selectedDoctorId);
              return (
                <button
                  key={docId}
                  type="button"
                  className={`doctor-tile ${isSelected ? 'doctor-tile--selected' : ''} ${
                    !doc.isAvailable ? 'doctor-tile--unavailable' : ''
                  }`}
                  onClick={() => setSelectedDoctorId(String(docId))}
                >
                  <div className="doctor-tile__top">
                    <strong>{doc.name}</strong>
                    <span
                      className={`availability-pill ${
                        doc.isAvailable
                          ? 'availability-pill--available'
                          : 'availability-pill--unavailable'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                  <span className="doctor-tile__spec">{doc.specialization}</span>
                  <span className="doctor-tile__fee">
                    Consultation Fee: ₹{Number(doc.consultationFee).toLocaleString('en-IN')}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="booking-grid">
        <form className="card form booking-form" onSubmit={handleSubmit}>
          {formFeedback && (
            <div
              className={`alert ${
                formFeedback.type === 'error'
                  ? 'alert--error'
                  : formFeedback.type === 'success'
                    ? 'alert--success'
                    : 'alert--info'
              }`}
              role="status"
            >
              <span>{formFeedback.message}</span>
              {formFeedback.type === 'success' && (
                <div className="alert__action">
                  <Link to="/my-appointments" className="alert__link">
                    Go to My Appointments →
                  </Link>
                </div>
              )}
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
                    ? 'No doctors available'
                    : 'Choose a doctor'}
              </option>
              {doctors.map((doc) => {
                const docId = doc._id ?? doc.id;
                return (
                  <option key={docId} value={docId}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {doc.isAvailable ? '' : ' [Unavailable]'}
                  </option>
                );
              })}
            </select>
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

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={submitting || loadingDoctors}
          >
            {submitting ? 'Booking Appointment…' : 'Confirm Appointment'}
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
              <dt>Availability</dt>
              <dd>
                {selectedDoctor
                  ? selectedDoctor.isAvailable
                    ? 'Available'
                    : 'Unavailable'
                  : '—'}
              </dd>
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
