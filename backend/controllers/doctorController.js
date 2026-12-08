const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/v1/doctors
 * Public endpoint returning safe doctor profiles and consultation fees.
 */
const getDoctors = asyncHandler(async (_req, res) => {
  const doctors = await Doctor.find(
    {},
    'name specialization consultationFee isAvailable'
  ).sort({ name: 1 });

  return res.status(200).json({
    success: true,
    count: doctors.length,
    doctors,
  });
});

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only endpoint to toggle availability.
 * Kept modular for Task 5 cache invalidation hook.
 */
const toggleDoctorAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid doctor ID.',
    });
  }

  const doctor = await Doctor.findById(id).select(
    'name specialization consultationFee isAvailable'
  );

  if (!doctor) {
    return res.status(404).json({
      success: false,
      message: 'Doctor not found.',
    });
  }

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  // Task 5 hook: invalidate doctor list cache here when caching is enabled.

  return res.status(200).json({
    success: true,
    message: 'Doctor availability updated.',
    doctor,
  });
});

module.exports = {
  getDoctors,
  toggleDoctorAvailability,
};
