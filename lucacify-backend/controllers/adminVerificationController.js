// controllers/adminVerificationController.js - Admin Verification System (REAL DATA)
const AdminVerification = require('../models/AdminVerification');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { uploadToS3, deleteFromS3 } = require('../middleware/uploadMiddleware');

// @desc    Submit verification application
// @route   POST /api/admin/verification/submit
// @access  Private (Service Provider)
const submitVerification = async (req, res) => {
  try {
    const {
      personalInfo,
      addressInfo,
      businessInfo,
      compliance
    } = req.body;

    const userId = req.user.id;

    // Check if user has a service provider profile
    const user = await User.findById(userId);
    if (!user || !user.serviceProviderProfile) {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found. Please complete your profile first.'
      });
    }

    // Check if verification already exists
    const existingVerification = await AdminVerification.findOne({
      provider: user.serviceProviderProfile,
      status: { $in: ['pending', 'under_review', 'approved'] }
    });

    if (existingVerification) {
      return res.status(400).json({
        success: false,
        message: 'Verification application already exists',
        data: {
          verificationId: existingVerification._id,
          status: existingVerification.status
        }
      });
    }

    // Validate required compliance agreements
    if (!compliance.termsAccepted || !compliance.privacyPolicyAccepted || !compliance.backgroundCheckConsent) {
      return res.status(400).json({
        success: false,
        message: 'All compliance agreements must be accepted'
      });
    }

    // Process uploaded documents (assume they're already uploaded via file upload route)
    const documents = {
      identity: req.body.documents?.identity,
      address: req.body.documents?.address,
      businessLicense: req.body.documents?.businessLicense,
      insurance: req.body.documents?.insurance,
      certifications: req.body.documents?.certifications || [],
      portfolio: req.body.documents?.portfolio || [],
      references: req.body.documents?.references || []
    };

    // Validate required documents
    if (!documents.identity || !documents.address) {
      return res.status(400).json({
        success: false,
        message: 'Identity document and proof of address are required'
      });
    }

    // Create verification application
    const verification = new AdminVerification({
      provider: user.serviceProviderProfile,
      user: userId,
      requestType: 'initial_verification',
      documents,
      personalInfo: {
        ...personalInfo,
        phoneNumber: personalInfo.phoneNumber || req.user.phone
      },
      addressInfo,
      businessInfo,
      compliance: {
        ...compliance,
        termsAcceptedAt: new Date(),
        privacyPolicyAcceptedAt: new Date(),
        backgroundCheckConsentAt: new Date()
      },
      timeline: [{
        action: 'submitted',
        description: 'Verification application submitted',
        performedBy: userId,
        timestamp: new Date()
      }]
    });

    await verification.save();

    // Create notification for admin
    await Notification.createNotification(
      null, // System notification
      'new_verification_application',
      'New Verification Application',
      `${user.serviceProviderProfile.displayName} has submitted a verification application`,
      {
        relatedEntity: {
          type: 'verification',
          id: verification._id
        },
        priority: 'normal',
        isAdminNotification: true
      }
    );

    // Update user service provider status
    await User.findByIdAndUpdate(userId, {
      'serviceProviderProfile.status': 'under_review'
    });

    res.status(201).json({
      success: true,
      message: 'Verification application submitted successfully',
      data: {
        verificationId: verification._id,
        status: verification.status,
        submittedAt: verification.createdAt,
        completionPercentage: verification.completionPercentage
      }
    });

  } catch (error) {
    console.error('Submit verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit verification application',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get all pending verifications (Admin only)
// @route   GET /api/admin/verification/pending
// @access  Private (Admin)
const getPendingVerifications = async (req, res) => {
  try {
    const { limit = 50, page = 1, sortBy = 'createdAt', order = 'asc' } = req.query;

    const skip = (page - 1) * limit;
    const sortOptions = {};
    sortOptions[sortBy] = order === 'desc' ? -1 : 1;

    const [verifications, totalCount] = await Promise.all([
      AdminVerification.find({ 
        status: { $in: ['pending', 'under_review'] } 
      })
      .populate('provider', 'displayName primaryService location profileImage')
      .populate('user', 'name email phone avatar')
      .sort(sortOptions)
      .limit(parseInt(limit))
      .skip(skip)
      .lean(),
      
      AdminVerification.countDocuments({ 
        status: { $in: ['pending', 'under_review'] } 
      })
    ]);

    const formattedVerifications = verifications.map(verification => ({
      id: verification._id,
      provider: {
        id: verification.provider?._id,
        name: verification.provider?.displayName,
        service: verification.provider?.primaryService,
        location: verification.provider?.location?.city + ', ' + verification.provider?.location?.state,
        profileImage: verification.provider?.profileImage
      },
      user: {
        name: verification.user?.name,
        email: verification.user?.email,
        phone: verification.user?.phone,
        avatar: verification.user?.avatar
      },
      status: verification.status,
      requestType: verification.requestType,
      submittedAt: verification.createdAt,
      ageInDays: Math.floor((new Date() - verification.createdAt) / (1000 * 60 * 60 * 24)),
      completionPercentage: verification.completionPercentage || 0,
      documentsCount: Object.keys(verification.documents).filter(key => verification.documents[key]).length,
      resubmissionCount: verification.metrics?.resubmissionCount || 0
    }));

    res.status(200).json({
      success: true,
      data: formattedVerifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      },
      message: 'Pending verifications retrieved successfully'
    });

  } catch (error) {
    console.error('Get pending verifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve pending verifications',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get verification details (Admin only)
// @route   GET /api/admin/verification/:verificationId
// @access  Private (Admin)
const getVerificationDetails = async (req, res) => {
  try {
    const { verificationId } = req.params;

    const verification = await AdminVerification.findById(verificationId)
      .populate('provider', 'displayName primaryService services location profileImage stats')
      .populate('user', 'name email phone avatar createdAt')
      .populate('adminReview.reviewedBy', 'name email')
      .populate('timeline.performedBy', 'name')
      .lean();

    if (!verification) {
      return res.status(404).json({
        success: false,
        message: 'Verification application not found'
      });
    }

    // Format response with complete details
    const verificationDetails = {
      id: verification._id,
      provider: verification.provider,
      user: verification.user,
      status: verification.status,
      requestType: verification.requestType,
      
      // Documents with download URLs
      documents: verification.documents,
      
      // Personal and business information
      personalInfo: verification.personalInfo,
      addressInfo: verification.addressInfo,
      businessInfo: verification.businessInfo,
      
      // Compliance information
      compliance: verification.compliance,
      
      // Admin review details
      adminReview: verification.adminReview,
      
      // Background check information
      backgroundCheck: verification.backgroundCheck,
      
      // Timeline of actions
      timeline: verification.timeline,
      
      // Metrics and completion
      metrics: verification.metrics,
      completionPercentage: verification.completionPercentage || 0,
      ageInDays: Math.floor((new Date() - verification.createdAt) / (1000 * 60 * 60 * 24)),
      
      // Timestamps
      submittedAt: verification.createdAt,
      lastUpdated: verification.updatedAt,
      verificationExpiry: verification.verificationExpiry
    };

    res.status(200).json({
      success: true,
      data: verificationDetails,
      message: 'Verification details retrieved successfully'
    });

  } catch (error) {
    console.error('Get verification details error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve verification details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Approve verification (Admin only)
// @route   POST /api/admin/verification/:verificationId/approve
// @access  Private (Admin)
const approveVerification = async (req, res) => {
  try {
    const { verificationId } = req.params;
    const { comments, conditions = [] } = req.body;
    const adminId = req.user.id;

    const verification = await AdminVerification.findById(verificationId)
      .populate('provider user', 'name email displayName');

    if (!verification) {
      return res.status(404).json({
        success: false,
        message: 'Verification application not found'
      });
    }

    if (verification.status !== 'pending' && verification.status !== 'under_review') {
      return res.status(400).json({
        success: false,
        message: 'Verification cannot be approved in current status'
      });
    }

    // Approve the verification
    await verification.approve(adminId, comments, conditions);

    // Create notifications
    await Promise.all([
      // Notify the service provider
      Notification.createNotification(
        verification.user._id,
        'verification_approved',
        'Verification Approved',
        'Congratulations! Your verification application has been approved. You can now start accepting bookings.',
        {
          relatedEntity: {
            type: 'verification',
            id: verification._id
          },
          priority: 'high'
        }
      ),
      
      // Log admin action
      Notification.createNotification(
        null,
        'admin_action',
        'Verification Approved',
        `Admin approved verification for ${verification.provider.displayName}`,
        {
          relatedEntity: {
            type: 'verification',
            id: verification._id
          },
          isAdminNotification: true,
          performedBy: adminId
        }
      )
    ]);

    res.status(200).json({
      success: true,
      message: 'Verification approved successfully',
      data: {
        verificationId: verification._id,
        status: verification.status,
        approvedAt: verification.adminReview.reviewedAt,
        approvedBy: req.user.name,
        conditions: conditions
      }
    });

  } catch (error) {
    console.error('Approve verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve verification',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Reject verification (Admin only)
// @route   POST /api/admin/verification/:verificationId/reject
// @access  Private (Admin)
const rejectVerification = async (req, res) => {
  try {
    const { verificationId } = req.params;
    const { reason, details, comments } = req.body;
    const adminId = req.user.id;

    // Validate rejection reason
    const validReasons = [
      'incomplete_documents',
      'invalid_documents',
      'insufficient_experience',
      'failed_background_check',
      'policy_violation',
      'other'
    ];

    if (!validReasons.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rejection reason'
      });
    }

    const verification = await AdminVerification.findById(verificationId)
      .populate('provider user', 'name email displayName');

    if (!verification) {
      return res.status(404).json({
        success: false,
        message: 'Verification application not found'
      });
    }

    if (verification.status !== 'pending' && verification.status !== 'under_review') {
      return res.status(400).json({
        success: false,
        message: 'Verification cannot be rejected in current status'
      });
    }

    // Reject the verification
    await verification.reject(adminId, reason, details, comments);

    // Create notifications
    await Promise.all([
      // Notify the service provider
      Notification.createNotification(
        verification.user._id,
        'verification_rejected',
        'Verification Rejected',
        `Your verification application has been rejected. Reason: ${details || reason}. You can resubmit after addressing the issues.`,
        {
          relatedEntity: {
            type: 'verification',
            id: verification._id
          },
          priority: 'high'
        }
      ),
      
      // Log admin action
      Notification.createNotification(
        null,
        'admin_action',
        'Verification Rejected',
        `Admin rejected verification for ${verification.provider.displayName} - Reason: ${reason}`,
        {
          relatedEntity: {
            type: 'verification',
            id: verification._id
          },
          isAdminNotification: true,
          performedBy: adminId
        }
      )
    ]);

    res.status(200).json({
      success: true,
      message: 'Verification rejected successfully',
      data: {
        verificationId: verification._id,
        status: verification.status,
        rejectedAt: verification.adminReview.reviewedAt,
        rejectedBy: req.user.name,
        reason: reason,
        details: details
      }
    });

  } catch (error) {
    console.error('Reject verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reject verification',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Request resubmission (Admin only)
// @route   POST /api/admin/verification/:verificationId/resubmit
// @access  Private (Admin)
const requestResubmission = async (req, res) => {
  try {
    const { verificationId } = req.params;
    const { comments, requiredChanges = [] } = req.body;
    const adminId = req.user.id;

    const verification = await AdminVerification.findById(verificationId)
      .populate('provider user', 'name email displayName');

    if (!verification) {
      return res.status(404).json({
        success: false,
        message: 'Verification application not found'
      });
    }

    if (verification.status !== 'pending' && verification.status !== 'under_review') {
      return res.status(400).json({
        success: false,
        message: 'Verification cannot be marked for resubmission in current status'
      });
    }

    // Request resubmission
    await verification.requestResubmission(adminId, comments, requiredChanges);

    // Create notifications
    await Promise.all([
      // Notify the service provider
      Notification.createNotification(
        verification.user._id,
        'verification_resubmission_required',
        'Verification Resubmission Required',
        `Your verification application needs some updates. Please review the feedback and resubmit: ${comments}`,
        {
          relatedEntity: {
            type: 'verification',
            id: verification._id
          },
          priority: 'high'
        }
      ),
      
      // Log admin action
      Notification.createNotification(
        null,
        'admin_action',
        'Verification Resubmission Requested',
        `Admin requested resubmission for ${verification.provider.displayName}`,
        {
          relatedEntity: {
            type: 'verification',
            id: verification._id
          },
          isAdminNotification: true,
          performedBy: adminId
        }
      )
    ]);

    res.status(200).json({
      success: true,
      message: 'Resubmission requested successfully',
      data: {
        verificationId: verification._id,
        status: verification.status,
        requestedAt: verification.adminReview.reviewedAt,
        requestedBy: req.user.name,
        requiredChanges: requiredChanges,
        resubmissionCount: verification.metrics.resubmissionCount
      }
    });

  } catch (error) {
    console.error('Request resubmission error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to request resubmission',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get verification statistics (Admin only)
// @route   GET /api/admin/verification/stats
// @access  Private (Admin)
const getVerificationStats = async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const startDate = new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000);

    const [
      overallStats,
      recentApplications,
      statusDistribution,
      averageProcessingTimes,
      topRejectionReasons
    ] = await Promise.all([
      // Overall statistics
      AdminVerification.aggregate([
        {
          $group: {
            _id: null,
            totalApplications: { $sum: 1 },
            approvedApplications: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejectedApplications: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            },
            pendingApplications: {
              $sum: { $cond: [{ $in: ['$status', ['pending', 'under_review']] }, 1, 0] }
            },
            averageProcessingTime: { $avg: '$metrics.processingTime' },
            averageResubmissions: { $avg: '$metrics.resubmissionCount' }
          }
        }
      ]),

      // Recent applications trend
      AdminVerification.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
            },
            count: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
            },
            rejected: {
              $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
            }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Status distribution
      AdminVerification.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            percentage: { $sum: 1 }
          }
        }
      ]),

      // Average processing times by status
      AdminVerification.aggregate([
        { $match: { 'metrics.processingTime': { $exists: true } } },
        {
          $group: {
            _id: '$status',
            averageTime: { $avg: '$metrics.processingTime' },
            minTime: { $min: '$metrics.processingTime' },
            maxTime: { $max: '$metrics.processingTime' }
          }
        }
      ]),

      // Top rejection reasons
      AdminVerification.aggregate([
        { $match: { status: 'rejected' } },
        {
          $group: {
            _id: '$adminReview.rejectionReason',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ])
    ]);

    // Calculate approval rate
    const stats = overallStats[0] || {
      totalApplications: 0,
      approvedApplications: 0,
      rejectedApplications: 0,
      pendingApplications: 0,
      averageProcessingTime: 0,
      averageResubmissions: 0
    };

    const approvalRate = stats.totalApplications > 0 
      ? ((stats.approvedApplications / stats.totalApplications) * 100).toFixed(2)
      : 0;

    const rejectionRate = stats.totalApplications > 0
      ? ((stats.rejectedApplications / stats.totalApplications) * 100).toFixed(2)
      : 0;

    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalApplications: stats.totalApplications,
          approvedApplications: stats.approvedApplications,
          rejectedApplications: stats.rejectedApplications,
          pendingApplications: stats.pendingApplications,
          approvalRate: parseFloat(approvalRate),
          rejectionRate: parseFloat(rejectionRate),
          averageProcessingTime: Math.round(stats.averageProcessingTime || 0),
          averageResubmissions: Number((stats.averageResubmissions || 0).toFixed(2))
        },
        trends: {
          recentApplications,
          period: `${period} days`
        },
        distribution: {
          byStatus: statusDistribution,
          processingTimes: averageProcessingTimes,
          rejectionReasons: topRejectionReasons
        }
      },
      message: 'Verification statistics retrieved successfully'
    });

  } catch (error) {
    console.error('Get verification stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve verification statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get recent verification activity (Admin only)
// @route   GET /api/admin/verification/activity
// @access  Private (Admin)
const getRecentActivity = async (req, res) => {
  try {
    const { days = 7, limit = 50 } = req.query;
    
    const recentActivity = await AdminVerification.getRecentActivity(parseInt(days));
    
    const formattedActivity = recentActivity.slice(0, parseInt(limit)).map(verification => ({
      id: verification._id,
      provider: {
        name: verification.provider?.displayName,
        service: verification.provider?.primaryService
      },
      user: {
        name: verification.user?.name,
        email: verification.user?.email
      },
      status: verification.status,
      action: verification.timeline[verification.timeline.length - 1]?.action,
      reviewedBy: verification.adminReview?.reviewedBy?.name,
      updatedAt: verification.updatedAt,
      ageInDays: Math.floor((new Date() - verification.createdAt) / (1000 * 60 * 60 * 24))
    }));

    res.status(200).json({
      success: true,
      data: formattedActivity,
      total: formattedActivity.length,
      period: `${days} days`,
      message: 'Recent verification activity retrieved successfully'
    });

  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve recent verification activity',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Upload verification documents
// @route   POST /api/admin/verification/upload-documents
// @access  Private (Service Provider)
const uploadVerificationDocuments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { verificationId, documentType } = req.body;

    // Validate document type
    const validDocTypes = ['identity', 'address', 'businessLicense', 'insurance', 'certification', 'portfolio', 'reference'];
    if (!validDocTypes.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type'
      });
    }

    // Find verification (if updating existing) or service provider
    let verification = null;
    if (verificationId) {
      verification = await AdminVerification.findOne({
        _id: verificationId,
        user: userId
      });
    }

    // File should be uploaded via upload middleware before reaching here
    if (!req.uploadedFileUrl) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const documentUrl = req.uploadedFileUrl;
    
    res.status(200).json({
      success: true,
      message: 'Document uploaded successfully',
      data: {
        documentType,
        documentUrl,
        uploadedAt: new Date()
      }
    });

  } catch (error) {
    console.error('Upload documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload document',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get user's verification status
// @route   GET /api/admin/verification/my-status
// @access  Private (Service Provider)
const getMyVerificationStatus = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find user with service provider profile
    const user = await User.findById(userId);
    if (!user || !user.serviceProviderProfile) {
      return res.status(404).json({
        success: false,
        message: 'Service provider profile not found'
      });
    }

    // Find verification application
    const verification = await AdminVerification.findOne({
      provider: user.serviceProviderProfile
    }).sort({ createdAt: -1 }); // Get most recent

    if (!verification) {
      return res.status(200).json({
        success: true,
        data: {
          hasApplication: false,
          isVerified: user.serviceProviderProfile.isVerified,
          message: 'No verification application found. You can submit an application to get verified.'
        }
      });
    }

    const verificationStatus = {
      hasApplication: true,
      verificationId: verification._id,
      status: verification.status,
      isVerified: user.serviceProviderProfile.isVerified,
      submittedAt: verification.createdAt,
      lastUpdated: verification.updatedAt,
      completionPercentage: verification.completionPercentage || 0,
      
      // Admin feedback (if any)
      adminFeedback: verification.adminReview?.comments,
      rejectionReason: verification.adminReview?.rejectionReason,
      rejectionDetails: verification.adminReview?.rejectionDetails,
      conditions: verification.adminReview?.conditions,
      resubmissionCount: verification.metrics?.resubmissionCount || 0,
      
      // Next steps
      nextSteps: getNextSteps(verification.status, verification.adminReview),
      
      // Expiration info (if approved)
      verificationExpiry: verification.verificationExpiry,
      nextRenewalDate: verification.nextRenewalDate,
      renewalRequired: verification.renewalRequired
    };

    res.status(200).json({
      success: true,
      data: verificationStatus,
      message: 'Verification status retrieved successfully'
    });

  } catch (error) {
    console.error('Get verification status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve verification status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Helper function to determine next steps for user
const getNextSteps = (status, adminReview) => {
  switch (status) {
    case 'pending':
      return ['Wait for admin review', 'Ensure all documents are uploaded', 'Complete profile information'];
    case 'under_review':
      return ['Application is being reviewed', 'Admin will contact you if additional information is needed'];
    case 'approved':
      return ['Verification complete', 'You can now accept bookings', 'Maintain good service ratings'];
    case 'rejected':
      return ['Review rejection reason', 'Address the issues mentioned', 'Resubmit application when ready'];
    case 'resubmission_required':
      const steps = ['Review admin feedback', 'Update required documents/information'];
      if (adminReview?.conditions) {
        steps.push(...adminReview.conditions.map(condition => `Address: ${condition}`));
      }
      steps.push('Resubmit updated application');
      return steps;
    default:
      return ['Contact support for assistance'];
  }
};

module.exports = {
  submitVerification,
  getPendingVerifications,
  getVerificationDetails,
  approveVerification,
  rejectVerification,
  requestResubmission,
  getVerificationStats,
  getRecentActivity,
  uploadVerificationDocuments,
  getMyVerificationStatus
};