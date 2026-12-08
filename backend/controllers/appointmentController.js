const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function normalizeDateToUTC(input) {
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(input).trim());
  if (ymdMatch) {
    return new Date(
      Date.UTC(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3]))
    );
  }
  const parsed = new Date(input);
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
}

function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/appointments
 * Books an appointment for the authenticated patient with server-side fee calculation.
 */
const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(400).json({
      success: false,
      message: 'Selected doctor does not exist.',
    });
  }

  if (!doctor.isAvailable) {
    return res.status(400).json({
      success: false,
      message: 'Selected doctor is currently unavailable.',
    });
  }

  const normalizedDate = normalizeDateToUTC(date);

  const existingBooking = await Appointment.findOne({
    doctorId,
    date: normalizedDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  });

  if (existingBooking) {
    return res.status(409).json({
      success: false,
      message: 'This time slot is already booked for the selected doctor.',
    });
  }

  const resolvedVisitType = visitType || 'in-person';

  // Always compute fee on the server; ignore any fee submitted by the client.
  const fee =
    resolvedVisitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;

  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId,
    date: normalizedDate,
    timeSlot,
    visitType: resolvedVisitType,
    status: 'booked',
    fee,
  });

  await appointment.populate('doctorId', 'name specialization');

  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  });

  return res.status(201).json({
    success: true,
    message: 'Appointment booked successfully.',
    appointment,
  });
});

/**
 * GET /api/v1/appointments/my
 * Returns the authenticated patient's appointments sorted newest first.
 */
const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization');

  return res.status(200).json({
    success: true,
    count: appointments.length,
    appointments,
  });
});

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels a booked appointment owned by the authenticated patient.
 */
const cancelAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment ID.',
    });
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found.',
    });
  }

  if (String(appointment.patientId) !== String(req.user.id)) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only the appointment owner can cancel.',
    });
  }

  if (appointment.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel an appointment with status '${appointment.status}'.`,
    });
  }

  appointment.status = 'cancelled';
  await appointment.save();

  return res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully.',
    appointment,
  });
});

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only endpoint to advance an appointment strictly forward:
 * booked -> checked-in -> in-consultation -> completed.
 */
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid appointment ID.',
    });
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    return res.status(404).json({
      success: false,
      message: 'Appointment not found.',
    });
  }

  const nextStatus = NEXT_STATUS_MAP[appointment.status];
  if (!nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Cannot advance appointment from status '${appointment.status}'.`,
    });
  }

  if (req.body?.status && req.body.status !== nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition. Next allowed status is '${nextStatus}'.`,
    });
  }

  appointment.status = nextStatus;
  await appointment.save();

  return res.status(200).json({
    success: true,
    message: `Appointment status updated to '${nextStatus}'.`,
    appointment,
  });
});

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
