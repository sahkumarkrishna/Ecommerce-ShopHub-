const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');
const Customer = require('../../../models/Customer');
const jwt = require('jsonwebtoken');
const config = require('../../../config/env');
const { sendRegistrationConfirmation } = require('../../../utils/emailService');

const generateToken = (id, rememberMe = false) => {
  const expiresIn = rememberMe ? '90d' : config.jwtExpire;
  return jwt.sign({ id }, config.jwtSecret, { expiresIn });
};

const sendTokenResponse = (user, statusCode, res, rememberMe = false) => {
  const token = generateToken(user.id, rememberMe);
  const cookieDays = rememberMe ? 90 : config.jwtCookieExpire;
  const options = {
    expires: new Date(Date.now() + cookieDays * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
  };
  user.password = undefined;
  res.status(statusCode).cookie('token', token, options).json({
    success: true,
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      avatar: user.avatar,
    },
  });
};

// @desc    Register a new customer (name, email, password)
// @route   POST /api/v1/auth/customer/register
// @access  Public
exports.customerRegister = asyncHandler(async (req, res, next) => {
  const { name, email, phone, password } = req.body;

  if (!name || !email || !phone || !password) {
    return next(new ErrorResponse('Name, email, phone, and password are required', 400));
  }

  const existingEmail = await User.findByEmail(email.toLowerCase());
  if (existingEmail) {
    return next(new ErrorResponse('Email already registered', 400));
  }

  const formatted = phone.replace(/\s/g, '');
  const fullPhone = formatted.startsWith('+') ? formatted : `+91${formatted}`;

  const existingPhone = await User.findOne({ phone: fullPhone });
  if (existingPhone) {
    return next(new ErrorResponse('Phone number already registered', 400));
  }

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone: fullPhone,
    password,
    role: 'customer',
  });

  // Auto-create Customer profile linked to this user
  try {
    await Customer.create({
      name,
      email: email.toLowerCase(),
      phone: fullPhone,
      status: 'active',
      source: 'online',
    });
  } catch (custErr) {
    console.error('[Customer] Auto-create profile failed:', custErr.message);
  }

  // Send registration confirmation email
  try {
    await sendRegistrationConfirmation(user.email, { name: user.name, password });
  } catch (emailErr) {
    console.error('[Email] sendRegistrationConfirmation failed:', emailErr.message);
  }

  sendTokenResponse(user, 201, res);
});

// @desc    Login customer with email + password
// @route   POST /api/v1/auth/customer/login
// @access  Public
exports.customerLogin = asyncHandler(async (req, res, next) => {
  const { email, password, rememberMe } = req.body;

  if (!email || !password) {
    return next(new ErrorResponse('Please provide email and password', 400));
  }

  const user = await User.findByEmailWithPassword(email.toLowerCase());

  if (!user) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  if (user.role !== 'customer') {
    return next(new ErrorResponse('Please use the appropriate login page for your role', 401));
  }

  if (!user.isActive) {
    return next(new ErrorResponse('Your account has been deactivated. Please contact support.', 403));
  }

  const isMatch = await User.matchPassword(password, user.password);
  if (!isMatch) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  await User.update(user.id, { lastLogin: new Date() });

  sendTokenResponse(user, 200, res, rememberMe === true);
});
