const express = require('express');
const router = express.Router();
const { 
  registerUser, 
  verifyOTP, 
  loginUser, 
  forgotPassword, 
  resetPassword,
  resendOTP,
  verifyPhoneOTP,
  resendPhoneOTP,
  firebaseLogin,
  logout
} = require('../controllers/authController');
const {
  registrationLimiter,
  loginLimiter,
  otpLimiter,
  passwordResetLimiter,
  rateLimiter
} = require('../middleware/rateLimitMiddleware');
const { authenticateJWT } = require('../middleware/authMiddleware');
const passport = require('../auth/passport');

// Basic auth endpoints with specific rate limiters
router.post('/register', registrationLimiter, registerUser);
router.post('/verify-otp', otpLimiter, verifyOTP);
router.post('/resend-otp', otpLimiter, resendOTP);
router.post('/login', loginLimiter, loginUser);
router.post('/forgot-password', passwordResetLimiter, forgotPassword);
router.post('/reset-password', passwordResetLimiter, resetPassword);

// Firebase/Social login endpoints
router.post('/firebase-login', rateLimiter, firebaseLogin);

// Phone verification endpoints (require authentication)
router.post('/verify-phone-otp', otpLimiter, authenticateJWT, verifyPhoneOTP);
router.post('/resend-phone-otp', otpLimiter, authenticateJWT, resendPhoneOTP);

// Logout endpoint
router.post('/logout', authenticateJWT, logout);

// OAuth routes with general rate limiter (less restrictive for social auth)
router.get('/google', rateLimiter, passport.authenticate('google', { 
  scope: ['profile', 'email'], 
  session: false 
}));

router.get('/google/callback', 
  passport.authenticate('google', {
    failureRedirect: `${process.env.FRONTEND_URL}/auth/login?error=google_failed`,
    session: false,
  }), 
  (req, res) => {
    const token = req.user.token;
    res.redirect(`${process.env.FRONTEND_URL}/dashboard/user?token=${token}`);
  }
);

router.get('/facebook', rateLimiter, passport.authenticate('facebook', { 
  scope: ['email'], 
  session: false 
}));

router.get('/facebook/callback', 
  passport.authenticate('facebook', {
    failureRedirect: `${process.env.FRONTEND_URL}/auth/login?error=facebook_failed`,
    session: false,
  }), 
  (req, res) => {
    const token = req.user.token;
    res.redirect(`${process.env.FRONTEND_URL}/dashboard/user?token=${token}`);
  }
);

router.get('/apple', rateLimiter, passport.authenticate('apple', { 
  scope: ['email', 'name'], 
  session: false 
}));

router.get('/apple/callback', 
  passport.authenticate('apple', {
    failureRedirect: `${process.env.FRONTEND_URL}/auth/login?error=apple_failed`,
    session: false,
  }), 
  (req, res) => {
    const token = req.user.token;
    res.redirect(`${process.env.FRONTEND_URL}/dashboard/user?token=${token}`);
  }
);

module.exports = router;