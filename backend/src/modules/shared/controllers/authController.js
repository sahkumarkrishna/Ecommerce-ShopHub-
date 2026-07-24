const asyncHandler = require('../../../utils/asyncHandler');
const ErrorResponse = require('../../../utils/errorResponse');
const User = require('../../../models/User');
const config = require('../../../config/env');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { sendRegistrationConfirmation, sendEmail } = require('../../../utils/emailService');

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
      company: user.company_name ? {
        name: user.company_name,
        address: user.company_address,
        gstNumber: user.company_gstNumber,
        phone: user.company_phone,
        email: user.company_email,
      } : undefined,
      employeeId: user.employeeId,
      department: user.department,
      commissionRate: user.commissionRate,
      assignedOfficer: user.assignedOfficer,
      address: user.address_street ? {
        street: user.address_street,
        city: user.address_city,
        state: user.address_state,
        postalCode: user.address_postalCode,
        country: user.address_country,
      } : undefined,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      panNumber: user.panNumber,
      aadhaarNumber: user.aadhaarNumber,
      bankDetails: user.bankDetails,
      upiId: user.upiId,
      emergencyContact: user.emergencyContact,
      skills: user.skills,
      preferredArea: user.preferredArea,
      businessCategory: user.businessCategory,
      website: user.website,
      gstNumber: user.gstNumber,
      businessRegistrationNumber: user.businessRegistrationNumber,
    },
  });
};

// ============================================================
// REGISTRATION (Client, FSO, Customer)
// ============================================================
exports.register = asyncHandler(async (req, res, next) => {
  const {
    name, email, password, phone, role,
    company, gstNumber, panNumber, businessRegistrationNumber, businessCategory, website,
    employeeId, dateOfBirth, gender, aadhaarNumber, skills, preferredArea, bankDetails, upiId, emergencyContact,
    address,
  } = req.body;

  const allowedRoles = ['client', 'field_sales_officer', 'customer'];
  if (!allowedRoles.includes(role || 'customer')) {
    return next(new ErrorResponse('Registration only allowed for Client, FSO, or Customer', 400));
  }

  if (role === 'client' && (!company || !company.name)) {
    return next(new ErrorResponse('Company name is required for client registration', 400));
  }
  if (!email) {
    return next(new ErrorResponse('Email is required for registration', 400));
  }
  if (!phone) {
    return next(new ErrorResponse('Phone number is required for registration', 400));
  }

  const existingEmail = await User.findOne({ email: email.toLowerCase() });
  if (existingEmail) {
    return next(new ErrorResponse('Email already registered', 400));
  }

  const formatted = phone.replace(/\s/g, '');
  const fullPhone = formatted.startsWith('+') ? formatted : `+91${formatted}`;
  const existingPhone = await User.findOne({ phone: fullPhone });
  if (existingPhone) {
    return next(new ErrorResponse('Phone number already registered', 400));
  }

  const userData = {
    name,
    email: email.toLowerCase(),
    password,
    phone: fullPhone,
    role: role || 'customer',
  };

  if (role === 'client') {
    const companyName = company?.name || company;
    if (companyName) userData.company_name = typeof companyName === 'string' ? companyName : companyName;
    if (company?.address || address) userData.company_address = company?.address || address;
    if (company?.gstNumber || gstNumber) userData.company_gstNumber = company?.gstNumber || gstNumber;
    if (company?.phone || phone) userData.company_phone = company?.phone || phone;
    if (company?.email || email) userData.company_email = company?.email || email;
    if (panNumber) userData.panNumber = panNumber;
    if (businessRegistrationNumber) userData.businessRegistrationNumber = businessRegistrationNumber;
    if (businessCategory) userData.businessCategory = businessCategory;
    if (website) userData.website = website;
  }

  if (role === 'field_sales_officer') {
    if (phone && !userData.phone) userData.phone = phone.replace(/\s/g, '');
    if (employeeId) userData.employeeId = employeeId;
    if (dateOfBirth) userData.dateOfBirth = dateOfBirth;
    if (gender) userData.gender = gender;
    if (aadhaarNumber) userData.aadhaarNumber = aadhaarNumber;
    if (panNumber) userData.panNumber = panNumber;
    if (skills) userData.skills = skills;
    if (preferredArea) userData.preferredArea = preferredArea;
    if (bankDetails) {
      if (bankDetails.accountNumber) userData.bankDetails_accountNumber = bankDetails.accountNumber;
      if (bankDetails.ifscCode) userData.bankDetails_ifscCode = bankDetails.ifscCode;
      if (bankDetails.bankName) userData.bankDetails_bankName = bankDetails.bankName;
    }
    if (upiId) userData.upiId = upiId;
    if (emergencyContact) {
      if (emergencyContact.name) userData.emergencyContact_name = emergencyContact.name;
      if (emergencyContact.phone) userData.emergencyContact_phone = emergencyContact.phone;
    }
  }

  if (address) {
    if (address.street) userData.address_street = address.street;
    if (address.city) userData.address_city = address.city;
    if (address.state) userData.address_state = address.state;
    if (address.postalCode) userData.address_postalCode = address.postalCode;
    if (address.country) userData.address_country = address.country;
  }

  const user = await User.create(userData);

  // Send registration confirmation email
  try {
    await sendRegistrationConfirmation(user.email, { name: user.name, password });
  } catch (emailErr) {
    console.error('[Email] sendRegistrationConfirmation failed:', emailErr.message);
  }

  sendTokenResponse(user, 201, res);
});

// ============================================================
// LOGIN (email + password)
// ============================================================
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password, rememberMe } = req.body;

  if (!email || !password) {
    return next(new ErrorResponse('Please provide an email and password', 400));
  }

  const user = await User.findByEmailWithPassword(email.toLowerCase());
  if (!user) {
    return next(new ErrorResponse('Invalid credentials', 401));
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

// ============================================================
// FORGOT PASSWORD
// ============================================================
exports.forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return next(new ErrorResponse('Please provide your email address', 400));
  }

  const user = await User.findByEmail(email.toLowerCase());
  if (!user) {
    return next(new ErrorResponse('This email is not associated with any role. Please register first.', 404));
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  await User.setResetPasswordToken(user.id, hashedToken);

  const resetUrl = `${config.clientUrl}/reset-password/${resetToken}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #333;">Password Reset Request</h2>
      <p>Hello ${user.name},</p>
      <p>We received a request to reset your password. Click the button below to set a new password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #2874F0; color: #fff; padding: 12px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Reset Password</a>
      </div>
      <p style="color: #666; font-size: 14px;">This link will expire in <strong>15 minutes</strong>.</p>
      <p style="color: #666; font-size: 14px;">If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
      <p style="color: #999; font-size: 12px;">Sales Portal</p>
    </div>
  `;

  try {
    await sendEmail({ to: user.email, subject: 'Password Reset - Sales Portal', html });
    res.status(200).json({
      success: true,
      message: 'Password reset link has been sent to your email.',
    });
  } catch (err) {
    // Clear the token if email fails
    await User.clearResetPasswordToken(user.id);
    return next(new ErrorResponse('Email could not be sent. Please try again later.', 500));
  }
});

// ============================================================
// RESET PASSWORD
// ============================================================
exports.resetPassword = asyncHandler(async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password) {
    return next(new ErrorResponse('Please provide a new password', 400));
  }

  if (password.length < 6) {
    return next(new ErrorResponse('Password must be at least 6 characters', 400));
  }

  // Hash the token from params to match what's stored
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findByResetToken(hashedToken);
  if (!user) {
    return next(new ErrorResponse('Invalid or expired reset token', 400));
  }

  // Set new password and clear reset token
  const salt = await require('bcryptjs').genSalt(10);
  const hashedPassword = await require('bcryptjs').hash(password, salt);

  await User.pool.query(
    'UPDATE users SET password = ?, resetPasswordToken = NULL, resetPasswordExpire = NULL WHERE id = ?',
    [hashedPassword, user.id]
  );

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

// ============================================================
// LOGOUT
// ============================================================
exports.logout = asyncHandler(async (req, res, next) => {
  res.cookie('token', 'none', { expires: new Date(Date.now() + 10 * 1000), httpOnly: true });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

// ============================================================
// GET ME
// ============================================================
exports.getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  res.status(200).json({
    success: true,
    user: {
      id: user.id, name: user.name, email: user.email, role: user.role,
      phone: user.phone, avatar: user.avatar,
      company: user.company_name ? {
        name: user.company_name,
        address: user.company_address,
        gstNumber: user.company_gstNumber,
        phone: user.company_phone,
        email: user.company_email,
      } : undefined,
      employeeId: user.employeeId, department: user.department,
      hireDate: user.hireDate, manager: user.manager, commissionRate: user.commissionRate,
      assignedOfficer: user.assignedOfficer, isActive: user.isActive,
      lastLogin: user.lastLogin, createdAt: user.createdAt,
      address: user.address_street ? {
        street: user.address_street,
        city: user.address_city,
        state: user.address_state,
        postalCode: user.address_postalCode,
        country: user.address_country,
      } : undefined,
      dateOfBirth: user.dateOfBirth, gender: user.gender,
      panNumber: user.panNumber, aadhaarNumber: user.aadhaarNumber,
      bankDetails: user.bankDetails_accountNumber ? {
        accountNumber: user.bankDetails_accountNumber,
        ifscCode: user.bankDetails_ifscCode,
        bankName: user.bankDetails_bankName,
      } : undefined,
      upiId: user.upiId,
      emergencyContact: user.emergencyContact_name ? {
        name: user.emergencyContact_name,
        phone: user.emergencyContact_phone,
      } : undefined,
      skills: user.skills, preferredArea: user.preferredArea, businessCategory: user.businessCategory,
      website: user.website, gstNumber: user.gstNumber,
      businessRegistrationNumber: user.businessRegistrationNumber,
    },
  });
});

// ============================================================
// UPDATE DETAILS
// ============================================================
exports.updateDetails = asyncHandler(async (req, res, next) => {
  const allowed = ['name', 'email', 'phone', 'avatar', 'dateOfBirth', 'gender', 'skills', 'preferredArea', 'upiId'];
  const fieldsToUpdate = {};
  allowed.forEach(key => { if (req.body[key] !== undefined) fieldsToUpdate[key] = req.body[key]; });

  // Handle nested company fields
  if (req.body.company) {
    const c = req.body.company;
    if (c.name !== undefined) fieldsToUpdate.company_name = c.name;
    if (c.address !== undefined) fieldsToUpdate.company_address = c.address;
    if (c.gstNumber !== undefined) fieldsToUpdate.company_gstNumber = c.gstNumber;
    if (c.phone !== undefined) fieldsToUpdate.company_phone = c.phone;
    if (c.email !== undefined) fieldsToUpdate.company_email = c.email;
  }
  // Handle nested address fields
  if (req.body.address) {
    const a = req.body.address;
    if (a.street !== undefined) fieldsToUpdate.address_street = a.street;
    if (a.city !== undefined) fieldsToUpdate.address_city = a.city;
    if (a.state !== undefined) fieldsToUpdate.address_state = a.state;
    if (a.postalCode !== undefined) fieldsToUpdate.address_postalCode = a.postalCode;
    if (a.country !== undefined) fieldsToUpdate.address_country = a.country;
  }
  // Handle nested bankDetails
  if (req.body.bankDetails) {
    const b = req.body.bankDetails;
    if (b.accountNumber !== undefined) fieldsToUpdate.bankDetails_accountNumber = b.accountNumber;
    if (b.ifscCode !== undefined) fieldsToUpdate.bankDetails_ifscCode = b.ifscCode;
    if (b.bankName !== undefined) fieldsToUpdate.bankDetails_bankName = b.bankName;
  }
  // Handle nested emergencyContact
  if (req.body.emergencyContact) {
    const ec = req.body.emergencyContact;
    if (ec.name !== undefined) fieldsToUpdate.emergencyContact_name = ec.name;
    if (ec.phone !== undefined) fieldsToUpdate.emergencyContact_phone = ec.phone;
  }

  await User.update(req.user.id, fieldsToUpdate);
  const user = await User.findById(req.user.id);
  res.status(200).json({
    success: true,
    user: {
      id: user.id, name: user.name, email: user.email, role: user.role,
      phone: user.phone, avatar: user.avatar,
      company: user.company_name ? {
        name: user.company_name,
        address: user.company_address,
        gstNumber: user.company_gstNumber,
        phone: user.company_phone,
        email: user.company_email,
      } : undefined,
      employeeId: user.employeeId, department: user.department,
      commissionRate: user.commissionRate, assignedOfficer: user.assignedOfficer,
      address: user.address_street ? {
        street: user.address_street,
        city: user.address_city,
        state: user.address_state,
        postalCode: user.address_postalCode,
        country: user.address_country,
      } : undefined,
    },
  });
});

// ============================================================
// UPDATE PASSWORD
// ============================================================
exports.updatePassword = asyncHandler(async (req, res, next) => {
  const user = await User.findByEmailWithPassword(req.user.email);
  if (!(await User.matchPassword(req.body.currentPassword, user.password))) {
    return next(new ErrorResponse('Password is incorrect', 401));
  }
  await User.updatePassword(user.id, req.body.newPassword);
  sendTokenResponse(user, 200, res);
});

// ============================================================
// UPDATE LOCATION
// ============================================================
exports.updateLocation = asyncHandler(async (req, res, next) => {
  const { longitude, latitude } = req.body;
  if (longitude === undefined || latitude === undefined) {
    return next(new ErrorResponse('Longitude and latitude are required', 400));
  }
  await User.update(req.user.id, {
    location: JSON.stringify({ type: 'Point', coordinates: [longitude, latitude] }),
    lastLocationUpdate: new Date(),
  });
  res.status(200).json({ success: true, message: 'Location updated' });
});

// ============================================================
// NOTIFICATION PREFERENCES
// ============================================================
exports.getNotificationPreferences = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  res.status(200).json({
    success: true,
    data: user.notificationPreferences || {
      email: true, sms: true, push: true,
      orderUpdates: true, promotions: false, chatMessages: true,
    },
  });
});

exports.updateNotificationPreferences = asyncHandler(async (req, res, next) => {
  const allowed = ['email', 'sms', 'push', 'orderUpdates', 'promotions', 'chatMessages', 'shippingAlerts', 'paymentReminders'];
  const prefs = {};
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) prefs[key] = req.body[key];
  });

  if (Object.keys(prefs).length === 0) {
    return next(new ErrorResponse('No valid preferences provided', 400));
  }

  const user = await User.update(req.user.id, { notificationPreferences: prefs });
  res.status(200).json({ success: true, data: user.notificationPreferences });
});
