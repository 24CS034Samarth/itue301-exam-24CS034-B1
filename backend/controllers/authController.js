const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

function formatSafeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

/**
 * POST /api/v1/auth/register
 * Registers a new patient account (always forces role = 'patient').
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (!name || !email || !password || !phone) {
    return res.status(400).json({
      success: false,
      message: 'name, email, password, and phone are required.',
    });
  }

  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long.',
    });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
  }

  // Always force role = 'patient'; ignore any client-supplied role.
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    phone: String(phone).trim(),
    role: 'patient',
  });

  return res.status(201).json({
    success: true,
    message: 'Patient registered successfully.',
    user: formatSafeUser(user),
  });
});

/**
 * POST /api/v1/auth/login
 * Authenticates a user and returns a 1-hour JWT containing { id, role }.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.comparePassword(String(password)))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }

  const token = jwt.sign(
    { id: user._id.toString(), role: user.role },
    jwtSecret,
    { expiresIn: '1h' }
  );

  return res.status(200).json({
    success: true,
    token,
    user: formatSafeUser(user),
  });
});

module.exports = {
  register,
  login,
};
