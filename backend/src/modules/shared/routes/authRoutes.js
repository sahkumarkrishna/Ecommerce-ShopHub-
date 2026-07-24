const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../../../middleware/auth');
const { validate } = require('../../../middleware/validate');
const { registerValidation, loginValidation, updateDetailsValidation, updatePasswordValidation } = require('../validators/authValidator');
const { body } = require('express-validator');

// ============================================================
// PUBLIC ROUTES
// ============================================================

// Registration (Client, FSO, Customer)
router.post('/register', registerValidation, validate, authController.register);

// Email + password login
router.post('/login', loginValidation, validate, authController.login);

// Forgot password
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Valid email is required'),
], validate, authController.forgotPassword);

// Reset password
router.put('/reset-password/:token', [
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], validate, authController.resetPassword);

// ============================================================
// PROTECTED ROUTES
// ============================================================
router.use(protect);

router.get('/me', authController.getMe);
router.post('/logout', authController.logout);
router.put('/updatedetails', updateDetailsValidation, validate, authController.updateDetails);
router.put('/updatepassword', updatePasswordValidation, validate, authController.updatePassword);

// Location
router.put('/location', [
  require('express-validator').body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  require('express-validator').body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
], validate, authController.updateLocation);

// Notification Preferences
router.get('/notification-preferences', authController.getNotificationPreferences);
router.put('/notification-preferences', authController.updateNotificationPreferences);

module.exports = router;
