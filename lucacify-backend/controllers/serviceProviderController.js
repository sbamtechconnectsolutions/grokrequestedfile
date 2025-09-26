// controllers/serviceProviderController.js - COMPLETE - Uses ONLY User Model
const User = require('../models/User');
const Booking = require('../models/Booking');
const crypto = require('crypto');
const { uploadSingle } = require('../middleware/uploadMiddleware');

// Service Provider Status Flow
const PROVIDER_STATUS = {
  UNDER_REVIEW: 'under_review',
  PENDING_VERIFICATION: 'pending_verification', 
  VERIFICATION_IN_PROGRESS: 'verification_in_progress',
  APPROVED: 'approved',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  REJECTED: 'rejected'
};

// Status transitions allowed
const ALLOWED_STATUS_TRANSITIONS = {
  [PROVIDER_STATUS.UNDER_REVIEW]: [PROVIDER_STATUS.PENDING_VERIFICATION, PROVIDER_STATUS.APPROVED, PROVIDER_STATUS.REJECTED],
  [PROVIDER_STATUS.PENDING_VERIFICATION]: [PROVIDER_STATUS.VERIFICATION_IN_PROGRESS, PROVIDER_STATUS.REJECTED],
  [PROVIDER_STATUS.VERIFICATION_IN_PROGRESS]: [PROVIDER_STATUS.APPROVED, PROVIDER_STATUS.REJECTED, PROVIDER_STATUS.PENDING_VERIFICATION],
  [PROVIDER_STATUS.APPROVED]: [PROVIDER_STATUS.ACTIVE, PROVIDER_STATUS.SUSPENDED],
  [PROVIDER_STATUS.ACTIVE]: [PROVIDER_STATUS.SUSPENDED, PROVIDER_STATUS.UNDER_REVIEW],
  [PROVIDER_STATUS.SUSPENDED]: [PROVIDER_STATUS.ACTIVE, PROVIDER_STATUS.REJECTED],
  [PROVIDER_STATUS.REJECTED]: [PROVIDER_STATUS.UNDER_REVIEW]
};

// Helper to generate verification code
const generateVerificationCode = () => {
  return `LP-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
};

// === ONBOARDING & PROFILE MANAGEMENT ===

// Create provider profile (for onboarding)
const createProvider = async (req, res) => {
  try {
    const userId = req.user.id;
    const providerData = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'service_provider') {
      return res.status(400).json({
        success: false,
        message: 'User must have service_provider role'
      });
    }

    // Initialize service provider profile if it doesn't exist
    if (!user.serviceProviderProfile) {
      user.serviceProviderProfile = {};
    }

    // Update provider profile with onboarding data
    Object.assign(user.serviceProviderProfile, {
      displayName: providerData.displayName || user.name,
      about: providerData.about,
      services: providerData.services || [],
      animals: providerData.petTypes || [],
      primaryService: providerData.services?.[0] || 'Pet care',
      location: providerData.location,
      verificationCode: generateVerificationCode(),
      status: PROVIDER_STATUS.UNDER_REVIEW,
      isVerified: false
    });

    await user.save();

    res.status(201).json({
      success: true,
      message: 'Service provider profile created successfully',
      data: {
        id: user._id,
        verificationCode: user.serviceProviderProfile.verificationCode,
        status: user.serviceProviderProfile.status
      }
    });

  } catch (error) {
    console.error('Create provider error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create provider profile'
    });
  }
};

// 1. FIXED getProviderProfile function (around line 110-130)
const getProviderProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId)
      .select('-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil')
      .lean();
    
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    const provider = user.serviceProviderProfile || {};

    // FIXED: Ensure verification code exists
    if (!provider.verificationCode) {
      const crypto = require('crypto');
      const newVerificationCode = `LP-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      
      await User.findByIdAndUpdate(userId, {
        'serviceProviderProfile.verificationCode': newVerificationCode
      });
      
      provider.verificationCode = newVerificationCode;
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          dateOfBirth: user.dateOfBirth,
          gender: user.gender,
          address: user.address,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified,
          isProfileComplete: user.isProfileComplete,
          accountStatus: user.accountStatus,
          lastLogin: user.lastLogin,
          createdAt: user.createdAt,
          role: user.role
        },
        provider: {
          ...provider,
          id: provider._id || userId,
          // FIXED: Ensure these fields are always present and correct
          status: provider.status || 'under_review',
          isVerified: Boolean(provider.isVerified || false),
          verificationCode: provider.verificationCode
        }
      }
    });

  } catch (error) {
    console.error('Get provider profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider profile'
    });
  }
};
// Update service provider profile
const updateProviderProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    // Initialize profile if doesn't exist
    if (!user.serviceProviderProfile) {
      user.serviceProviderProfile = {
        status: PROVIDER_STATUS.UNDER_REVIEW,
        isVerified: false
      };
    }

    // Update allowed fields
    const allowedUpdates = [
      'displayName', 'about', 'experience', 'certifications', 
      'location', 'serviceRadius', 'pricing', 'businessInfo',
      'profileImage', 'services', 'animals', 'primaryService'
    ];

    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        user.serviceProviderProfile[field] = updates[field];
      }
    });

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: user.serviceProviderProfile
    });

  } catch (error) {
    console.error('Update provider profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile'
    });
  }
};

// Update provider services
const updateProviderServices = async (req, res) => {
  try {
    const userId = req.user.id;
    const { services, animals, primaryService, pricing } = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    if (!user.serviceProviderProfile) {
      user.serviceProviderProfile = {};
    }

    // Update services
    if (services) user.serviceProviderProfile.services = services;
    if (animals) user.serviceProviderProfile.animals = animals;
    if (primaryService) user.serviceProviderProfile.primaryService = primaryService;
    if (pricing) {
      user.serviceProviderProfile.pricing = {
        ...user.serviceProviderProfile.pricing,
        ...pricing
      };
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Services updated successfully',
      data: {
        services: user.serviceProviderProfile.services,
        animals: user.serviceProviderProfile.animals,
        primaryService: user.serviceProviderProfile.primaryService,
        pricing: user.serviceProviderProfile.pricing
      }
    });

  } catch (error) {
    console.error('Update provider services error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update services'
    });
  }
};

// Update root-level user profile data
const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update root-level user fields
    const allowedUserUpdates = [
      'name', 'dateOfBirth', 'gender', 'address', 'avatar'
    ];

    allowedUserUpdates.forEach(field => {
      if (updates[field] !== undefined) {
        user[field] = updates[field];
      }
    });

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User profile updated successfully',
      data: {
        id: user._id,
        name: user.name,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        address: user.address,
        avatar: user.avatar
      }
    });

  } catch (error) {
    console.error('Update user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user profile'
    });
  }
};
// === VERIFICATION & STATUS MANAGEMENT ===

// Get verification status and requirements
const getVerificationStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId).lean();
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    const provider = user.serviceProviderProfile;
    
    // Define requirements based on status
    const getRequirements = (status) => {
      switch(status) {
        case PROVIDER_STATUS.UNDER_REVIEW:
          return [
            'Complete profile information',
            'Upload profile picture',
            'Add service descriptions',
            'Set pricing information'
          ];
        case PROVIDER_STATUS.PENDING_VERIFICATION:
          return [
            'Upload government-issued ID',
            'Upload proof of address',
            'Upload relevant certifications (if applicable)',
            'Complete background check form'
          ];
        case PROVIDER_STATUS.VERIFICATION_IN_PROGRESS:
          return ['Documents under review by admin team'];
        case PROVIDER_STATUS.APPROVED:
          return ['Complete final onboarding steps'];
        case PROVIDER_STATUS.ACTIVE:
          return ['Account fully verified and active'];
        default:
          return [];
      }
    };

    res.status(200).json({
      success: true,
      data: {
        currentStatus: provider?.status || PROVIDER_STATUS.UNDER_REVIEW,
        isVerified: provider?.isVerified || false,
        verificationCode: provider?.verificationCode,
        requirements: getRequirements(provider?.status),
        documentsUploaded: provider?.verificationDocuments || [],
        statusHistory: provider?.statusHistory || [],
        adminFeedback: provider?.adminFeedback || null
      }
    });

  } catch (error) {
    console.error('Get verification status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch verification status'
    });
  }
};

// Submit verification documents
const submitVerificationDocuments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { documents, documentType } = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    if (!user.serviceProviderProfile) {
      return res.status(400).json({
        success: false,
        message: 'Provider profile not initialized'
      });
    }

    // Add documents
    if (!user.serviceProviderProfile.verificationDocuments) {
      user.serviceProviderProfile.verificationDocuments = [];
    }

    user.serviceProviderProfile.verificationDocuments.push({
      type: documentType,
      urls: documents,
      uploadedAt: new Date()
    });

    // Update status
    user.serviceProviderProfile.status = PROVIDER_STATUS.VERIFICATION_IN_PROGRESS;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Documents submitted successfully',
      data: {
        status: user.serviceProviderProfile.status,
        documentsCount: user.serviceProviderProfile.verificationDocuments.length
      }
    });

  } catch (error) {
    console.error('Submit verification documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit documents'
    });
  }
};

// === DASHBOARD & ANALYTICS ===

// 3. FIXED getProviderDashboard function - Make sure it returns consistent data
const getProviderDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).lean();
    
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    let provider = user.serviceProviderProfile || {};

    // Generate verification code if not exists
    if (!provider.verificationCode) {
      const crypto = require('crypto');
      const newVerificationCode = `LP-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      
      await User.findByIdAndUpdate(userId, {
        'serviceProviderProfile.verificationCode': newVerificationCode,
        'serviceProviderProfile.status': provider.status || 'under_review',
        'serviceProviderProfile.isVerified': provider.isVerified || false
      });
      
      provider.verificationCode = newVerificationCode;
    }

    // Get booking statistics (existing code...)
    const [totalBookings, pendingBookings, ongoingBookings, completedBookings, todayBookings] = await Promise.all([
      Booking.countDocuments({ provider: userId }),
      Booking.countDocuments({ provider: userId, status: 'pending' }),
      Booking.countDocuments({ provider: userId, status: 'in_progress' }),
      Booking.countDocuments({ provider: userId, status: 'completed' }),
      Booking.countDocuments({ 
        provider: userId,
        scheduledDateTime: {
          $gte: new Date().setHours(0, 0, 0, 0),
          $lt: new Date().setHours(23, 59, 59, 999)
        }
      })
    ]);

    // Get recent bookings (existing code...)
    const recentBookings = await Booking.find({ provider: userId })
      .populate('customer', 'name avatar')
      .populate('pet', 'name type')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Calculate earnings (existing code...)
    const totalEarnings = completedBookings * 50;
    const monthlyEarnings = Math.floor(totalEarnings * 0.3);
    const weeklyEarnings = Math.floor(monthlyEarnings * 0.25);
    
    // Calculate monthly growth (existing code...)
    const lastMonthStart = new Date();
    lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
    lastMonthStart.setDate(1);
    lastMonthStart.setHours(0, 0, 0, 0);
    
    const lastMonthEnd = new Date();
    lastMonthEnd.setDate(0);
    lastMonthEnd.setHours(23, 59, 59, 999);
    
    const lastMonthBookings = await Booking.countDocuments({
      provider: userId,
      status: 'completed',
      createdAt: { $gte: lastMonthStart, $lt: lastMonthEnd }
    });
    
    const lastMonthEarnings = lastMonthBookings * 50 * 0.3;
    const monthlyGrowth = lastMonthEarnings > 0 ? 
      Math.round(((monthlyEarnings - lastMonthEarnings) / lastMonthEarnings) * 100) : 0;

    // Format recent bookings (existing code...)
    const formattedBookings = recentBookings.map(booking => ({
      id: booking._id,
      customerName: booking.customer?.name || 'Unknown Customer',
      customerAvatar: booking.customer?.avatar,
      petName: booking.pet?.name || 'Pet',
      petType: booking.pet?.type || 'Unknown',
      service: booking.serviceType || 'Pet Care',
      status: booking.status,
      scheduledDate: booking.scheduledDateTime,
      amount: booking.pricing?.totalAmount || booking.totalAmount || 50
    }));

    // Calculate performance metrics (existing code...)
    const actualAcceptanceRate = totalBookings > 0 ? 
      Math.round(((totalBookings - (pendingBookings || 0)) / totalBookings) * 100) : 0;
    const actualCompletionRate = totalBookings > 0 ? 
      Math.round((completedBookings / totalBookings) * 100) : 0;

    // FIXED: Return consistent data structure
    res.status(200).json({
      success: true,
      data: {
        provider: {
          id: provider._id || userId,
          displayName: provider.displayName || user.name,
          profileImage: provider.profileImage || user.avatar,
          isVerified: Boolean(provider.isVerified || false), // FIXED: Ensure boolean
          status: provider.status || 'under_review',         // FIXED: Ensure string
          rating: provider.stats?.rating || 0,
          totalReviews: provider.stats?.reviewsCount || 0,
          verificationCode: provider.verificationCode,       // FIXED: Always present
          joinedDate: user.createdAt
        },
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar || provider.profileImage,
          role: user.role
        },
        stats: {
          totalBookings,
          pendingBookings,
          ongoingBookings,
          completedBookings,
          todayBookings,
          totalEarnings,
          monthlyEarnings,
          weeklyEarnings,
          monthlyGrowth,
          pendingPayments: Math.floor(monthlyEarnings * 0.1),
          availableBalance: Math.floor(monthlyEarnings * 0.9)
        },
        quickStats: {
          responseRate: actualAcceptanceRate || 0,
          completionRate: actualCompletionRate || 0,
          avgRating: provider.stats?.rating || 0,
          totalClients: totalBookings > 0 ? Math.ceil(totalBookings * 0.7) : 0
        },
        recentBookings: formattedBookings,
        upcomingBookings: [],
        recentPayments: []
      }
    });

  } catch (error) {
    console.error('Get provider dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data'
    });
  }
};

// Fixed verifyProviderStatus function in serviceProviderController.js
const verifyProviderStatus = async (req, res) => {
  try {
    const { verificationCode } = req.body;
    const userId = req.user.id;
    
    if (!verificationCode) {
      return res.status(400).json({
        success: false,
        message: 'Verification code is required'
      });
    }

    const user = await User.findById(userId);
    
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    const storedCode = user.serviceProviderProfile?.verificationCode;
    
    if (!storedCode || verificationCode.toUpperCase() !== storedCode.toUpperCase()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }

    const status = user.serviceProviderProfile?.status || 'under_review';
    const isVerified = Boolean(user.serviceProviderProfile?.isVerified || false);
    
    // Get admin feedback message
    const adminFeedback = user.serviceProviderProfile?.adminFeedback;
    let customMessage = '';
    
    if (adminFeedback && adminFeedback.message) {
      customMessage = adminFeedback.message;
    } else {
      // Default messages based on status
      const defaultMessages = {
        'under_review': 'Your account is currently under review by our admin team. You will receive an email once approved.',
        'pending_verification': 'Please upload your verification documents to proceed with account approval.',
        'verification_in_progress': 'Your documents are being reviewed. We will update you on the status soon.',
        'approved': 'Your account has been approved! Complete the final setup to start receiving bookings.',
        'active': 'Congratulations! Your account is verified and active. You can now receive bookings from pet owners.',
        'suspended': 'Your account is currently suspended. Please contact support.',
        'rejected': 'Your account application was not approved. Please contact support for more information.'
      };
      customMessage = defaultMessages[status] || 'Status unknown. Please contact support.';
    }

    // FIXED: Return data structure that matches frontend expectations
    res.status(200).json({
      success: true,
      status: status,           // Frontend expects this
      isVerified: isVerified,   // Frontend expects this
      message: customMessage,   // Frontend expects this
      lastUpdated: adminFeedback?.addedAt || user.serviceProviderProfile?.updatedAt || new Date().toISOString(),
      data: {
        status: status,
        isVerified: isVerified,
        verificationCode: storedCode,
        adminMessage: customMessage
      }
    });

  } catch (error) {
    console.error('Verify provider status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify status'
    });
  }
};

// Get provider statistics (for active providers only)
const getProviderStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '30' } = req.query; // days

    const user = await User.findById(userId).lean();
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    // Only active providers can view detailed stats
    if (user.serviceProviderProfile?.status !== PROVIDER_STATUS.ACTIVE) {
      return res.status(403).json({
        success: false,
        message: 'Detailed statistics only available for active providers'
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Get detailed statistics
    const [
      totalEarnings,
      periodBookings,
      avgRating,
      responseTime
    ] = await Promise.all([
      Booking.aggregate([
        { $match: { provider: userId, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Booking.countDocuments({
        provider: userId,
        createdAt: { $gte: startDate }
      }),
      Booking.aggregate([
        { $match: { provider: userId, rating: { $exists: true } } },
        { $group: { _id: null, avg: { $avg: '$rating' } } }
      ]),
      // Calculate average response time (placeholder)
      60 // minutes
    ]);

    res.status(200).json({
      success: true,
      data: {
        period: `${period} days`,
        earnings: {
          total: totalEarnings[0]?.total || 0,
          period: Math.floor((totalEarnings[0]?.total || 0) * 0.3)
        },
        bookings: {
          period: periodBookings,
          total: user.serviceProviderProfile?.stats?.totalBookings || 0
        },
        performance: {
          rating: avgRating[0]?.avg || 0,
          responseTime: responseTime,
          completionRate: user.serviceProviderProfile?.performance?.completionRate || 0
        }
      }
    });

  } catch (error) {
    console.error('Get provider stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider statistics'
    });
  }
};

// === EXISTING FUNCTIONS ===

// Upload provider image
const uploadProviderImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    // Initialize profile if doesn't exist
    if (!user.serviceProviderProfile) {
      user.serviceProviderProfile = {};
    }

    // Update both avatar and provider profile image
    user.avatar = req.file.url;
    user.serviceProviderProfile.profileImage = req.file.url;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile image updated successfully',
      data: {
        profileImageUrl: req.file.url
      }
    });

  } catch (error) {
    console.error('Upload provider image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload profile image'
    });
  }
};

// Update availability
const updateProviderAvailability = async (req, res) => {
  try {
    const userId = req.user.id;
    const { availability } = req.body;

    const user = await User.findById(userId);
    if (!user || user.role !== 'service_provider') {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }
    
    if (!user.serviceProviderProfile) {
      user.serviceProviderProfile = {};
    }
    
    if (availability) {
      user.serviceProviderProfile.availability = { 
        ...user.serviceProviderProfile.availability, 
        ...availability 
      };
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Availability updated successfully',
      data: {
        availability: user.serviceProviderProfile.availability
      }
    });

  } catch (error) {
    console.error('Update provider availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update availability'
    });
  }
};

// Get provider bookings
const getProviderBookings = async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    const query = { provider: req.user.id };
    if (status) query.status = status;

    const [bookings, totalCount] = await Promise.all([
      Booking.find(query)
        .populate('customer', 'name avatar phone')
        .populate('pet', 'name type breed age')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(skip)
        .lean(),
      Booking.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      },
      message: 'Bookings fetched successfully'
    });

  } catch (error) {
    console.error('Get provider bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bookings'
    });
  }
};

// Update booking status
const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, reason } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findOne({ 
      _id: bookingId, 
      provider: userId 
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Validate status transition
    const allowedTransitions = {
      pending: ['confirmed', 'declined'],
      confirmed: ['in_progress', 'cancelled'],
      in_progress: ['completed', 'cancelled']
    };

    if (!allowedTransitions[booking.status]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${booking.status} to ${status}`
      });
    }

    // Update booking status
    booking.updateStatus(status, reason, userId);
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking status updated successfully',
      data: {
        bookingId: booking._id,
        oldStatus: booking.statusHistory[booking.statusHistory.length - 2]?.status,
        newStatus: booking.status
      }
    });

  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update booking status'
    });
  }
};

// === ADMIN FUNCTIONS ===

// Get admin dashboard stats
const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalProviders,
      pendingApproval,
      activeProviders,
      rejectedProviders,
      totalUsers,
      totalBookings
    ] = await Promise.all([
      User.countDocuments({ role: 'service_provider' }),
      User.countDocuments({ 
        role: 'service_provider',
        'serviceProviderProfile.status': { 
          $in: [PROVIDER_STATUS.UNDER_REVIEW, PROVIDER_STATUS.PENDING_VERIFICATION, PROVIDER_STATUS.VERIFICATION_IN_PROGRESS]
        }
      }),
      User.countDocuments({ 
        role: 'service_provider',
        'serviceProviderProfile.status': PROVIDER_STATUS.ACTIVE
      }),
      User.countDocuments({ 
        role: 'service_provider',
        'serviceProviderProfile.status': PROVIDER_STATUS.REJECTED
      }),
      User.countDocuments({ role: 'user' }),
      Booking.countDocuments({})
    ]);

    // Get recent provider registrations
    const recentProviders = await User.find({ 
      role: 'service_provider' 
    })
    .select('name email serviceProviderProfile.displayName serviceProviderProfile.status createdAt')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalProviders,
          pendingApproval,
          activeProviders,
          rejectedProviders,
          totalUsers,
          totalBookings
        },
        recentProviders: recentProviders.map(provider => ({
          id: provider._id,
          name: provider.name,
          email: provider.email,
          displayName: provider.serviceProviderProfile?.displayName,
          status: provider.serviceProviderProfile?.status,
          registeredAt: provider.createdAt
        }))
      }
    });

  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch admin dashboard data'
    });
  }
};

// Get specific provider details for admin review
const getProviderDetails = async (req, res) => {
  try {
    const { providerId } = req.params;

    const user = await User.findOne({ 
      _id: providerId, 
      role: 'service_provider' 
    })
    .select('-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires')
    .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    // Get provider's booking history
    const bookingHistory = await Booking.find({ provider: providerId })
      .populate('customer', 'name email')
      .populate('pet', 'name type')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          registeredAt: user.createdAt,
          lastLogin: user.lastLogin,
          accountStatus: user.accountStatus,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified
        },
        provider: user.serviceProviderProfile,
        bookingHistory: bookingHistory
      }
    });

  } catch (error) {
    console.error('Get provider details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider details'
    });
  }
};

// Get provider verification documents
const getProviderDocuments = async (req, res) => {
  try {
    const { providerId } = req.params;

    const user = await User.findOne({ 
      _id: providerId, 
      role: 'service_provider' 
    })
    .select('serviceProviderProfile.verificationDocuments serviceProviderProfile.status')
    .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        providerId: providerId,
        status: user.serviceProviderProfile?.status,
        documents: user.serviceProviderProfile?.verificationDocuments || [],
        documentsCount: user.serviceProviderProfile?.verificationDocuments?.length || 0
      }
    });

  } catch (error) {
    console.error('Get provider documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider documents'
    });
  }
};

// Bulk update multiple providers
const bulkUpdateProviderStatus = async (req, res) => {
  try {
    const { providerIds, status, reason } = req.body;

    if (!Array.isArray(providerIds) || providerIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provider IDs array is required'
      });
    }

    const updates = [];
    const errors = [];

    for (const providerId of providerIds) {
      try {
        const user = await User.findOne({ 
          _id: providerId, 
          role: 'service_provider' 
        });

        if (!user) {
          errors.push({ providerId, error: 'Provider not found' });
          continue;
        }

        // Initialize profile if doesn't exist
        if (!user.serviceProviderProfile) {
          user.serviceProviderProfile = {};
        }

        const currentStatus = user.serviceProviderProfile.status || PROVIDER_STATUS.UNDER_REVIEW;

        // Validate status transition
        if (!ALLOWED_STATUS_TRANSITIONS[currentStatus]?.includes(status)) {
          errors.push({ 
            providerId, 
            error: `Cannot change status from ${currentStatus} to ${status}` 
          });
          continue;
        }

        // Update status
        user.serviceProviderProfile.status = status;
        
        if (status === PROVIDER_STATUS.ACTIVE) {
          user.serviceProviderProfile.isVerified = true;
        } else if (status === PROVIDER_STATUS.REJECTED) {
          user.serviceProviderProfile.isVerified = false;
        }

        // Add to status history
        if (!user.serviceProviderProfile.statusHistory) {
          user.serviceProviderProfile.statusHistory = [];
        }

        user.serviceProviderProfile.statusHistory.push({
          status: status,
          reason: reason || 'Bulk status update by admin',
          updatedBy: req.user.id,
          updatedAt: new Date()
        });

        await user.save();
        updates.push({ providerId, status: status });

      } catch (error) {
        errors.push({ providerId, error: error.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk update completed. ${updates.length} providers updated, ${errors.length} errors.`,
      data: {
        successful: updates,
        failed: errors
      }
    });

  } catch (error) {
    console.error('Bulk update provider status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to bulk update provider status'
    });
  }
};

// Get provider analytics
const getProviderAnalytics = async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Provider status distribution
    const statusDistribution = await User.aggregate([
      { $match: { role: 'service_provider' } },
      { 
        $group: { 
          _id: '$serviceProviderProfile.status', 
          count: { $sum: 1 } 
        } 
      }
    ]);

    // New provider registrations over time
    const newProviders = await User.aggregate([
      { 
        $match: { 
          role: 'service_provider',
          createdAt: { $gte: startDate }
        } 
      },
      {
        $group: {
          _id: { 
            $dateToString: { 
              format: "%Y-%m-%d", 
              date: "$createdAt" 
            } 
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Top services
    const topServices = await User.aggregate([
      { $match: { role: 'service_provider' } },
      { $unwind: '$serviceProviderProfile.services' },
      { 
        $group: { 
          _id: '$serviceProviderProfile.services', 
          count: { $sum: 1 } 
        } 
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Average ratings
    const avgRating = await User.aggregate([
      { 
        $match: { 
          role: 'service_provider',
          'serviceProviderProfile.stats.rating': { $gt: 0 }
        } 
      },
      { 
        $group: { 
          _id: null, 
          avgRating: { $avg: '$serviceProviderProfile.stats.rating' },
          totalProviders: { $sum: 1 }
        } 
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        period: `${period} days`,
        statusDistribution: statusDistribution,
        newProviders: newProviders,
        topServices: topServices,
        averageRating: avgRating[0]?.avgRating || 0,
        totalRatedProviders: avgRating[0]?.totalProviders || 0
      }
    });

  } catch (error) {
    console.error('Get provider analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider analytics'
    });
  }
};

// Get all pending providers (Admin only)
const getPendingProviders = async (req, res) => {
  try {
    const { status, limit = 20, page = 1 } = req.query;
    const skip = (page - 1) * limit;

    // Build query for providers needing review
    const query = { 
      role: 'service_provider',
      'serviceProviderProfile.status': { 
        $in: [
          PROVIDER_STATUS.UNDER_REVIEW,
          PROVIDER_STATUS.PENDING_VERIFICATION,
          PROVIDER_STATUS.VERIFICATION_IN_PROGRESS
        ]
      }
    };

    if (status) {
      query['serviceProviderProfile.status'] = status;
    }

    const [providers, totalCount] = await Promise.all([
      User.find(query)
        .select('name email phone avatar serviceProviderProfile createdAt')
        .sort({ 'serviceProviderProfile.status': 1, createdAt: -1 })
        .limit(parseInt(limit))
        .skip(skip)
        .lean(),
      User.countDocuments(query)
    ]);

    const formattedProviders = providers.map(user => ({
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      displayName: user.serviceProviderProfile?.displayName,
      primaryService: user.serviceProviderProfile?.primaryService,
      status: user.serviceProviderProfile?.status,
      verificationCode: user.serviceProviderProfile?.verificationCode,
      documentsSubmitted: user.serviceProviderProfile?.verificationDocuments?.length || 0,
      registeredAt: user.createdAt
    }));

    res.status(200).json({
      success: true,
      data: formattedProviders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      },
      message: 'Pending providers fetched successfully'
    });

  } catch (error) {
    console.error('Get pending providers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending providers'
    });
  }
};

// Fixed updateProviderStatus function (Admin only)
const updateProviderStatus = async (req, res) => {
  try {
    const { providerId } = req.params;
    const { status, reason, adminFeedback } = req.body;

    const user = await User.findOne({ 
      _id: providerId, 
      role: 'service_provider' 
    });
    // Update status
    user.serviceProviderProfile.status = status;
    // In your backend updateProviderStatus function, add this:
    if (status === PROVIDER_STATUS.ACTIVE) {
      user.serviceProviderProfile.isVerified = true;  // Force this to true
    }
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    const currentStatus = user.serviceProviderProfile?.status || PROVIDER_STATUS.UNDER_REVIEW;

    // Validate status transition
    if (!ALLOWED_STATUS_TRANSITIONS[currentStatus]?.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${currentStatus} to ${status}`
      });
    }

    // Initialize profile if doesn't exist
    if (!user.serviceProviderProfile) {
      user.serviceProviderProfile = {};
    }

    // Update status
    user.serviceProviderProfile.status = status;
    
    // Set verification status
    if (status === PROVIDER_STATUS.ACTIVE) {
      user.serviceProviderProfile.isVerified = true;
    } else if (status === PROVIDER_STATUS.REJECTED) {
      user.serviceProviderProfile.isVerified = false;
    }

    // Add to status history
    if (!user.serviceProviderProfile.statusHistory) {
      user.serviceProviderProfile.statusHistory = [];
    }

    user.serviceProviderProfile.statusHistory.push({
      status: status,
      reason: reason || 'Status updated by admin',
      updatedBy: req.user.id,
      updatedAt: new Date()
    });

    // FIXED: Add admin feedback properly
    if (adminFeedback && adminFeedback.trim()) {
      user.serviceProviderProfile.adminFeedback = {
        message: adminFeedback.trim(),
        addedBy: req.user.id,
        addedAt: new Date()
      };
    }

    // Mark as modified to ensure save
    user.markModified('serviceProviderProfile');
    await user.save();
    // Emit real-time status update via Socket.io
    const socketManager = require('../utils/socketManager');
    socketManager.sendNotificationToUser(providerId, {
      type: 'provider_status_update',
      data: {
        providerId: user._id,
        status: status,
        isVerified: user.serviceProviderProfile.isVerified,
        adminFeedback: user.serviceProviderProfile.adminFeedback
      }
    });

    // Send to admin dashboard for monitoring
    socketManager.sendToRole('admin', 'provider_status_changed', {
      providerId: user._id,
      providerName: user.name,
      oldStatus: currentStatus,
      newStatus: status,
      updatedBy: req.user.name,
      timestamp: new Date()
    });
    res.status(200).json({
      success: true,
      message: 'Provider status updated successfully',
      data: {
        providerId: user._id,
        oldStatus: currentStatus,
        newStatus: status,
        isVerified: user.serviceProviderProfile.isVerified,
        adminFeedback: user.serviceProviderProfile.adminFeedback
      }
    });

  } catch (error) {
    console.error('Update provider status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update provider status'
    });
  }
};

module.exports = {
  // Onboarding
  createProvider,
  getProviderProfile,
  updateProviderProfile,
  updateProviderServices,
  updateUserProfile,
  
  // Verification
  getVerificationStatus,
  submitVerificationDocuments,
  verifyProviderStatus, // NEW: Status verification with code
  
  // Dashboard & Analytics  
  getProviderDashboard,
  getProviderStats,
  
  // Operations
  uploadProviderImage: [uploadSingle('profileImage'), uploadProviderImage],
  updateProviderAvailability,
  getProviderBookings,
  updateBookingStatus,
  
  // Admin Functions
  getAdminDashboard,
  getPendingProviders,
  getProviderDetails,
  getProviderDocuments,
  updateProviderStatus,
  bulkUpdateProviderStatus,
  getProviderAnalytics,
  
  // Constants
  PROVIDER_STATUS
};