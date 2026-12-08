const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../utils/asyncHandler');
const {
  cache,
  DOCTORS_CACHE_KEY,
  DOCTORS_CACHE_TTL_SECONDS,
} = require('../utils/cache');

/**
 * GET /api/v1/doctors
 * Public endpoint returning safe doctor profiles and consultation fees.
 * Cached in memory for 60 seconds under 'doctors:all' with X-Cache header.
 */
const getDoctors = asyncHandler(async (_req, res) => {
  const cachedPayload = cache.get(DOCTORS_CACHE_KEY);

  if (cachedPayload) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json(cachedPayload);
  }

  const doctors = await Doctor.find(
    {},
    'name specialization consultationFee isAvailable'
  )
    .sort({ name: 1 })
    .lean();

  const responseBody = {
    success: true,
    count: doctors.length,
    doctors,
  };

  cache.set(DOCTORS_CACHE_KEY, responseBody, DOCTORS_CACHE_TTL_SECONDS);
  res.set('X-Cache', 'MISS');

  return res.status(200).json(responseBody);
});

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only endpoint to toggle availability and invalidate 'doctors:all' cache.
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

  cache.del(DOCTORS_CACHE_KEY);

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
