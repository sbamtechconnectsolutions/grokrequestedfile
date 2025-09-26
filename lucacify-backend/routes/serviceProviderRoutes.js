// routes/serviceProviderRoutes.js - Complete Routes File
const express = require('express');
const router = express.Router();

const { 
  getProviderDashboard,
  uploadProviderImage,
  updateProviderAvailability,
  getProviderBookings,
  getProviderProfile,
  updateProviderProfile,
  updateProviderServices,
  updateUserProfile,
  updateBookingStatus,
  createProvider,
  verifyProviderStatus, // NEW: Add this import
  getVerificationStatus,
  submitVerificationDocuments,
  getProviderStats,
  getAdminDashboard,
  getPendingProviders,
  getProviderDetails,
  getProviderDocuments,
  updateProviderStatus,
  bulkUpdateProviderStatus,
  getProviderAnalytics
} = require('../controllers/serviceProviderController');

const { authenticateJWT } = require('../middleware/authMiddleware');
const { hasRole, requireActiveProvider, requireVerifiedProvider } = require('../middleware/roleMiddleware');
const { uploadSingle } = require('../middleware/uploadMiddleware');
const { validateProviderCreation, validateProviderUpdate } = require('../middleware/validationMiddleware');
const { rateLimiter, uploadLimiter } = require('../middleware/rateLimitMiddleware');

// === ONBOARDING ROUTES ===
router.post('/create', 
  rateLimiter,
  authenticateJWT, 
  hasRole(['service_provider']),
  validateProviderCreation,
  createProvider
);

router.post('/upload-image',
  uploadLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  uploadProviderImage
);

// === PROFILE MANAGEMENT ===
router.get('/profile',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  getProviderProfile
);

router.put('/profile',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  updateProviderProfile
);

router.put('/services',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  updateProviderServices
);

router.put('/user-profile',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  updateUserProfile
);

// === DASHBOARD ROUTES ===
router.get('/dashboard',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  getProviderDashboard
);

router.put('/availability',
  rateLimiter,
  authenticateJWT,
  requireActiveProvider,
  updateProviderAvailability
);

// === VERIFICATION ROUTES ===
router.get('/verification-status',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  getVerificationStatus
);

router.post('/submit-documents',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  submitVerificationDocuments
);

router.post('/verify-status',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  verifyProviderStatus // NEW: Use the controller function
);

// === STATS AND ANALYTICS ===
router.get('/stats',
  rateLimiter,
  authenticateJWT,
  hasRole(['service_provider']),
  getProviderStats
);

// === BOOKING MANAGEMENT ===
router.get('/bookings',
  rateLimiter,
  authenticateJWT,
  requireActiveProvider,
  getProviderBookings
);

router.put('/bookings/:bookingId/status',
  rateLimiter,
  authenticateJWT,
  requireVerifiedProvider,
  updateBookingStatus
);

// Add this route to get provider's customers
router.get('/customers', authenticateJWT, hasRole(['service_provider']), async (req, res) => {
  try {
    const providerId = req.user.id;
    const { limit = 30 } = req.query;

    // Get customers who have bookings with this provider
    const Booking = require('../models/Booking');
    
    const customerBookings = await Booking.find({ 
      provider: providerId 
    })
    .populate('customer', 'name email avatar lastActiveAt createdAt')
    .select('customer')
    .lean();

    // Remove duplicates and format
    const uniqueCustomers = [];
    const seenIds = new Set();
    
    for (const booking of customerBookings) {
      if (booking.customer && !seenIds.has(booking.customer._id.toString())) {
        seenIds.add(booking.customer._id.toString());
        uniqueCustomers.push({
          id: booking.customer._id,
          name: booking.customer.name,
          email: booking.customer.email,
          avatar: booking.customer.avatar,
          isOnline: false, // Will be updated by socket manager
          lastActive: booking.customer.lastActiveAt || booking.customer.createdAt,
          joinedAt: booking.customer.createdAt
        });
      }
    }

    // Sort and limit
    uniqueCustomers.sort((a, b) => new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime());
    const limitedCustomers = uniqueCustomers.slice(0, parseInt(limit));

    res.json({
      success: true,
      data: limitedCustomers
    });
  } catch (error) {
    console.error('Get provider customers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customers'
    });
  }
});

// === ADMIN ROUTES ===
router.get('/admin/dashboard',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  getAdminDashboard
);

router.get('/admin/pending',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  getPendingProviders
);

router.get('/admin/provider/:providerId',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  getProviderDetails
);

router.get('/admin/provider/:providerId/documents',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  getProviderDocuments
);

router.put('/admin/provider/:providerId/status',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  updateProviderStatus
);

router.post('/admin/bulk-update',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  bulkUpdateProviderStatus
);

router.get('/admin/analytics',
  rateLimiter,
  authenticateJWT,
  hasRole(['admin']),
  getProviderAnalytics
);

module.exports = router;