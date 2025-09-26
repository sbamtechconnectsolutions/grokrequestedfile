// File: C:\LUCACIFY PROJECT\lucacify-backend\controllers\communicationController.js
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Booking = require('../models/Booking');
const mongoose = require('mongoose');
const socketManager = require('../utils/socketManager');

const isProduction = process.env.NODE_ENV === 'production';

// Detect contact information in message content
const detectContactInfo = (content) => {
  // Regular expressions for common contact information patterns
  const patterns = [
    {
      type: 'phone',
      regex: /(\+\d{1,3}\s?)?(\(\d{1,4}\))?\s?\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/,
      message: 'Phone numbers are not allowed in messages'
    },
    {
      type: 'email',
      regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/,
      message: 'Email addresses are not allowed in messages'
    },
    {
      type: 'social_media',
      regex: /(?:https?:\/\/)?(?:www\.)?(?:facebook|twitter|instagram|linkedin)\.com\/[a-zA-Z0-9._-]+\/?/,
      message: 'Social media links are not allowed in messages'
    },
    {
      type: 'social_handle',
      regex: /@([a-zA-Z0-9._-]{3,30})\b/,
      message: 'Social media handles are not allowed in messages'
    }
  ];

  // Check each pattern
  for (const pattern of patterns) {
    if (pattern.regex.test(content)) {
      return {
        allowed: false,
        message: pattern.message,
        type: pattern.type
      };
    }
  }

  return {
    allowed: true,
    message: 'No contact information detected'
  };
};

// Production-ready message sending with comprehensive validation
const sendMessage = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    console.log('Is detectContactInfo defined?', typeof detectContactInfo === 'function'); // Keep debug log

    const { recipientId, content, messageType = 'text', subject, priority = 'normal' } = req.body;
    const senderId = req.user.id;

    // Enhanced input validation
    const validationErrors = validateMessageInput({ recipientId, content, messageType, subject, priority });
    if (validationErrors.length > 0) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
        code: 'VALIDATION_ERROR'
      });
    }

    // 🔎 Step 1: Detect contact information before any DB work
    const contactCheck = detectContactInfo(content);
    if (!contactCheck.allowed) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: contactCheck.message,
        code: 'CONTACT_INFO_BLOCKED'
      });
    }

    // Step 2: Verify recipient exists and is active
    const recipient = await User.findById(recipientId)
      .select('name email role accountStatus serviceProviderProfile veterinaryProfile')
      .session(session);

    if (!recipient) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: 'Recipient not found',
        code: 'RECIPIENT_NOT_FOUND'
      });
    }

    if (recipient.accountStatus === 'suspended' || recipient.accountStatus === 'banned') {
      await session.abortTransaction();
      return res.status(403).json({
        success: false,
        message: 'Cannot send message to inactive user',
        code: 'RECIPIENT_INACTIVE'
      });
    }

    // Step 3: Get sender information
    const sender = await User.findById(senderId)
      .select('name email role accountStatus serviceProviderProfile veterinaryProfile')
      .session(session);

    if (!sender || sender.accountStatus !== 'active') {
      await session.abortTransaction();
      return res.status(401).json({
        success: false,
        message: 'Sender account not valid',
        code: 'SENDER_INVALID'
      });
    }

    // Step 4: Role-based communication validation
    const communicationCheck = await validateCommunicationRules(sender.role, recipient.role, senderId, recipientId);
    if (!communicationCheck.allowed) {
      await session.abortTransaction();
      return res.status(403).json({
        success: false,
        message: communicationCheck.reason,
        code: 'COMMUNICATION_NOT_ALLOWED'
      });
    }

    // Step 5: Rate limiting check (production)
    if (isProduction) {
      const recentMessages = await Message.countDocuments({
        senderId,
        createdAt: { $gte: new Date(Date.now() - 60000) } // Last minute
      }).session(session);

      if (recentMessages >= 10) {
        await session.abortTransaction();
        return res.status(429).json({
          success: false,
          message: 'Message rate limit exceeded',
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfter: 60
        });
      }
    }

    // Step 6: Create message with transaction
    const conversationId = generateConversationId(senderId, recipientId);
    const message = new Message({
      senderId,
      recipientId,
      message: content.trim(),
      subject: subject?.trim(),
      type: messageType === 'text' ? 'direct' : messageType, // Map 'text' to 'direct' for consistency (optional)
      priority,
      conversationId,
      metadata: {
        source: 'api',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        isServiceRequest: communicationCheck.isServiceRequest || false
      }
    });

    await message.save({ session });

    // Populate sender and recipient information
    await message.populate([
      { path: 'senderId', select: 'name avatar role' },
      { path: 'recipientId', select: 'name avatar role' }
    ]);

    // Commit transaction before external operations
    await session.commitTransaction();

    // Step 7: Send real-time notification (non-blocking)
    setImmediate(async () => {
      try {
        if (socketManager.isUserOnline(recipientId)) {
          socketManager.sendMessageToUser(recipientId, {
            message: message,
            conversationId: message.conversationId
          });
        }

        // Create in-app notification
        await Notification.createNotification(
          recipientId,
          communicationCheck.isServiceRequest ? 'service_request' : 'new_message',
          communicationCheck.isServiceRequest ? 'New Service Request' : 'New Message',
          communicationCheck.isServiceRequest
            ? `You have a new service request from ${sender.name}`
            : `You have a new message from ${sender.name}`,
          {
            priority: priority === 'urgent' ? 'urgent' : 'normal',
            relatedEntity: {
              type: communicationCheck.isServiceRequest ? 'service_request' : 'message',
              id: message._id,
              data: {
                senderId: senderId,
                senderName: sender.name,
                subject: subject,
                preview: content.substring(0, 100)
              }
            },
            content: {
              actionUrl: `/messages/${message.conversationId}`,
              actionText: communicationCheck.isServiceRequest ? 'View Service Request' : 'View Message'
            }
          }
        );
      } catch (notificationError) {
        console.error('Notification error:', notificationError);
      }
    });

    res.status(201).json({
      success: true,
      data: {
        messageId: message._id,
        conversationId: message.conversationId,
        timestamp: message.createdAt,
        recipient: {
          id: recipient._id,
          name: recipient.name
        },
        isServiceRequest: communicationCheck.isServiceRequest || false
      },
      message: communicationCheck.isServiceRequest ? 'Service request sent successfully' : 'Message sent successfully'
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Send message error:', {
      error: error.message,
      userId: req.user?.id,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to send message' : error.message,
      code: 'SEND_MESSAGE_ERROR'
    });
  } finally {
    await session.endSession();
  }
};

// Production-ready conversation retrieval
const getConversation = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    // Validate pagination parameters
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit))); // Cap at 100

    // Validate user ID format
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format',
        code: 'INVALID_USER_ID'
      });
    }

    // Validate conversation access
    const accessCheck = await validateConversationAccess(currentUserId, userId);
    if (!accessCheck.allowed) {
      return res.status(403).json({
        success: false,
        message: accessCheck.reason,
        code: 'ACCESS_DENIED'
      });
    }

    const conversationId = generateConversationId(currentUserId, userId);
    const skip = (pageNum - 1) * limitNum;

    // Use aggregation for better performance
    const pipeline = [
      { $match: { conversationId } },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limitNum },
      {
        $lookup: {
          from: 'users',
          localField: 'senderId',
          foreignField: '_id',
          as: 'sender',
          pipeline: [{ $project: { name: 1, avatar: 1, role: 1 } }]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'recipientId',
          foreignField: '_id',
          as: 'recipient',
          pipeline: [{ $project: { name: 1, avatar: 1, role: 1 } }]
        }
      },
      {
        $addFields: {
          senderId: { $arrayElemAt: ['$sender', 0] },
          recipientId: { $arrayElemAt: ['$recipient', 0] }
        }
      },
      { $unset: ['sender', 'recipient'] }
    ];

    const [messages, totalCount] = await Promise.all([
      Message.aggregate(pipeline),
      Message.countDocuments({ conversationId })
    ]);

    // Mark messages as read (non-blocking)
    setImmediate(async () => {
      try {
        const updateResult = await Message.updateMany(
          {
            conversationId,
            recipientId: currentUserId,
            isRead: false
          },
          {
            isRead: true,
            readAt: new Date()
          }
        );

        // Send read receipts via Socket.io
        if (updateResult.modifiedCount > 0) {
          const unreadSenders = [...new Set(
            messages
              .filter(msg => msg.recipientId._id.toString() === currentUserId && !msg.isRead)
              .map(msg => msg.senderId._id.toString())
          )];

          unreadSenders.forEach(senderId => {
            if (socketManager.isUserOnline(senderId)) {
              socketManager.io.to(`user_${senderId}`).emit('messages_read', {
                conversationId,
                readBy: currentUserId,
                readAt: new Date()
              });
            }
          });
        }
      } catch (readError) {
        console.error('Mark as read error:', readError);
      }
    });

    res.json({
      success: true,
      data: {
        messages: messages.reverse(), // Return in chronological order
        pagination: {
          current: pageNum,
          pages: Math.ceil(totalCount / limitNum),
          total: totalCount,
          limit: limitNum,
          hasNext: skip + limitNum < totalCount,
          hasPrev: pageNum > 1
        },
        conversationId
      },
      message: 'Conversation retrieved successfully'
    });

  } catch (error) {
    console.error('Get conversation error:', {
      error: error.message,
      userId: req.user?.id,
      targetUserId: req.params.userId,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to retrieve conversation' : error.message,
      code: 'GET_CONVERSATION_ERROR'
    });
  }
};

// Production-ready user conversations retrieval
const getUserConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 20, page = 1, type = 'all', includeArchived = false } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));

    // Build match criteria
    let matchCriteria = {
      $or: [
        { senderId: new mongoose.Types.ObjectId(userId) },
        { recipientId: new mongoose.Types.ObjectId(userId) }
      ]
    };

    if (!includeArchived || includeArchived === 'false') {
      matchCriteria.isArchived = { $ne: true };
    }

    if (type !== 'all') {
      matchCriteria.type = type;
    }

    // Optimized aggregation pipeline
    const pipeline = [
      { $match: matchCriteria },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$conversationId',
          latestMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$recipientId', new mongoose.Types.ObjectId(userId)] },
                    { $eq: ['$isRead', false] }
                  ]
                },
                1,
                0
              ]
            }
          },
          totalMessages: { $sum: 1 },
          lastActivity: { $first: '$createdAt' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'latestMessage.senderId',
          foreignField: '_id',
          as: 'sender',
          pipeline: [
            { $project: { name: 1, avatar: 1, role: 1, accountStatus: 1 } }
          ]
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'latestMessage.recipientId',
          foreignField: '_id',
          as: 'recipient',
          pipeline: [
            { $project: { name: 1, avatar: 1, role: 1, accountStatus: 1 } }
          ]
        }
      },
      {
        $addFields: {
          otherParticipant: {
            $cond: [
              { $eq: ['$latestMessage.senderId', new mongoose.Types.ObjectId(userId)] },
              { $arrayElemAt: ['$recipient', 0] },
              { $arrayElemAt: ['$sender', 0] }
            ]
          }
        }
      },
      { $match: { 'otherParticipant.accountStatus': { $ne: 'banned' } } },
      { $sort: { lastActivity: -1 } },
      { $skip: (pageNum - 1) * limitNum },
      { $limit: limitNum },
      { $unset: ['sender', 'recipient'] }
    ];

    const conversations = await Message.aggregate(pipeline);

    // Add online status for each participant
    const conversationsWithStatus = conversations.map(conv => ({
      ...conv,
      otherParticipant: {
        ...conv.otherParticipant,
        isOnline: socketManager.isUserOnline(conv.otherParticipant._id.toString())
      }
    }));

    res.json({
      success: true,
      data: conversationsWithStatus,
      pagination: {
        current: pageNum,
        limit: limitNum,
        hasNext: conversations.length === limitNum
      },
      message: 'Conversations retrieved successfully'
    });

  } catch (error) {
    console.error('Get conversations error:', {
      error: error.message,
      userId: req.user?.id,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to retrieve conversations' : error.message,
      code: 'GET_CONVERSATIONS_ERROR'
    });
  }
};

// Production-ready service provider discovery
const getAvailableProviders = async (req, res) => {
  try {
    const userId = req.user.id;
    const { service, location, page = 1, limit = 20, minRating = 0 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const minRatingNum = Math.max(0, Math.min(5, parseFloat(minRating) || 0));

    // Build optimized query
    let query = {
      role: 'service_provider',
      accountStatus: 'active',
      'serviceProviderProfile.status': 'active',
      'serviceProviderProfile.isVerified': true
    };

    // Add rating filter
    if (minRatingNum > 0) {
      query['serviceProviderProfile.stats.rating'] = { $gte: minRatingNum };
    }

    // Service filter with text index
    if (service) {
      query.$or = [
        { 'serviceProviderProfile.primaryService': { $regex: service, $options: 'i' } },
        { 'serviceProviderProfile.services': { $elemMatch: { $regex: service, $options: 'i' } } }
      ];
    }

    // Location filter
    if (location) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { 'serviceProviderProfile.location.city': { $regex: location, $options: 'i' } },
          { 'serviceProviderProfile.location.state': { $regex: location, $options: 'i' } }
        ]
      });
    }

    const skip = (pageNum - 1) * limitNum;

    // Use aggregation for better performance and computed fields
    const pipeline = [
      { $match: query },
      {
        $addFields: {
          effectiveRating: {
            $ifNull: ['$serviceProviderProfile.stats.rating', 0]
          },
          completedJobs: {
            $ifNull: ['$serviceProviderProfile.stats.completedJobs', 0]
          }
        }
      },
      {
        $sort: {
          effectiveRating: -1,
          completedJobs: -1,
          'serviceProviderProfile.stats.reviewsCount': -1
        }
      },
      { $skip: skip },
      { $limit: limitNum },
      {
        $project: {
          name: 1,
          avatar: 1,
          'serviceProviderProfile.displayName': 1,
          'serviceProviderProfile.primaryService': 1,
          'serviceProviderProfile.services': 1,
          'serviceProviderProfile.stats': 1,
          'serviceProviderProfile.location.city': 1,
          'serviceProviderProfile.location.state': 1,
          'serviceProviderProfile.pricing.hourlyRate': 1,
          'serviceProviderProfile.about': 1,
          effectiveRating: 1,
          completedJobs: 1
        }
      }
    ];

    const [providers, totalCount] = await Promise.all([
      User.aggregate(pipeline),
      User.countDocuments(query)
    ]);

    // Enhance with online status and sanitize data
    const enhancedProviders = providers.map(provider => ({
      id: provider._id,
      name: provider.serviceProviderProfile?.displayName || provider.name,
      avatar: provider.avatar,
      primaryService: provider.serviceProviderProfile?.primaryService,
      services: provider.serviceProviderProfile?.services?.slice(0, 5) || [], // Limit services
      rating: provider.effectiveRating,
      totalReviews: provider.serviceProviderProfile?.stats?.reviewsCount || 0,
      completedJobs: provider.completedJobs,
      location: {
        city: provider.serviceProviderProfile?.location?.city,
        state: provider.serviceProviderProfile?.location?.state
      },
      hourlyRate: provider.serviceProviderProfile?.pricing?.hourlyRate,
      about: provider.serviceProviderProfile?.about?.substring(0, 150), // Truncate description
      isOnline: socketManager.isUserOnline(provider._id.toString()),
      lastActive: socketManager.connectedUsers.get(provider._id.toString())?.lastSeen
    }));

    res.json({
      success: true,
      data: enhancedProviders,
      pagination: {
        current: pageNum,
        pages: Math.ceil(totalCount / limitNum),
        total: totalCount,
        limit: limitNum,
        hasNext: skip + limitNum < totalCount,
        hasPrev: pageNum > 1
      },
      filters: {
        service: service || null,
        location: location || null,
        minRating: minRatingNum
      },
      message: 'Service providers retrieved successfully'
    });

  } catch (error) {
    console.error('Get providers error:', {
      error: error.message,
      userId: req.user?.id,
      filters: req.query,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to retrieve service providers' : error.message,
      code: 'GET_PROVIDERS_ERROR'
    });
  }
};

// Production-ready veterinary doctor discovery
const getAvailableDoctors = async (req, res) => {
  try {
    const userId = req.user.id;
    const { specialization, location, page = 1, limit = 20, minRating = 0 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const minRatingNum = Math.max(0, Math.min(5, parseFloat(minRating) || 0));

    // Build query for active veterinary doctors
    let query = {
      role: 'veterinary_doctor',
      accountStatus: 'active',
      'veterinaryProfile.status': 'active',
      'veterinaryProfile.isVerified': true
    };

    // Rating filter
    if (minRatingNum > 0) {
      query['veterinaryProfile.stats.rating'] = { $gte: minRatingNum };
    }

    // Specialization filter
    if (specialization) {
      query['veterinaryProfile.specializations'] = {
        $elemMatch: { $regex: specialization, $options: 'i' }
      };
    }

    // Location filter
    if (location) {
      query.$or = [
        { 'veterinaryProfile.clinicInfo.city': { $regex: location, $options: 'i' } },
        { 'veterinaryProfile.clinicInfo.state': { $regex: location, $options: 'i' } }
      ];
    }

    const skip = (pageNum - 1) * limitNum;

    const pipeline = [
      { $match: query },
      {
        $addFields: {
          effectiveRating: {
            $ifNull: ['$veterinaryProfile.stats.rating', 0]
          },
          totalConsultations: {
            $ifNull: ['$veterinaryProfile.stats.totalConsultations', 0]
          }
        }
      },
      {
        $sort: {
          effectiveRating: -1,
          totalConsultations: -1,
          'veterinaryProfile.stats.reviewsCount': -1
        }
      },
      { $skip: skip },
      { $limit: limitNum },
      {
        $project: {
          name: 1,
          avatar: 1,
          'veterinaryProfile.displayName': 1,
          'veterinaryProfile.specializations': 1,
          'veterinaryProfile.stats': 1,
          'veterinaryProfile.clinicInfo.name': 1,
          'veterinaryProfile.clinicInfo.city': 1,
          'veterinaryProfile.clinicInfo.state': 1,
          'veterinaryProfile.consultationFee': 1,
          'veterinaryProfile.licenseNumber': 1,
          'veterinaryProfile.yearsOfExperience': 1,
          effectiveRating: 1,
          totalConsultations: 1
        }
      }
    ];

    const [doctors, totalCount] = await Promise.all([
      User.aggregate(pipeline),
      User.countDocuments(query)
    ]);

    // Enhance with online status and sanitize data
    const enhancedDoctors = doctors.map(doctor => ({
      id: doctor._id,
      name: doctor.veterinaryProfile?.displayName || doctor.name,
      avatar: doctor.avatar,
      specializations: doctor.veterinaryProfile?.specializations?.slice(0, 3) || [], // Limit specializations
      rating: doctor.effectiveRating,
      totalConsultations: doctor.totalConsultations,
      reviewsCount: doctor.veterinaryProfile?.stats?.reviewsCount || 0,
      clinicInfo: {
        name: doctor.veterinaryProfile?.clinicInfo?.name,
        city: doctor.veterinaryProfile?.clinicInfo?.city,
        state: doctor.veterinaryProfile?.clinicInfo?.state
      },
      consultationFee: doctor.veterinaryProfile?.consultationFee,
      yearsOfExperience: doctor.veterinaryProfile?.yearsOfExperience,
      licenseVerified: !!doctor.veterinaryProfile?.licenseNumber,
      isOnline: socketManager.isUserOnline(doctor._id.toString()),
      lastActive: socketManager.connectedUsers.get(doctor._id.toString())?.lastSeen
    }));

    res.json({
      success: true,
      data: enhancedDoctors,
      pagination: {
        current: pageNum,
        pages: Math.ceil(totalCount / limitNum),
        total: totalCount,
        limit: limitNum,
        hasNext: skip + limitNum < totalCount,
        hasPrev: pageNum > 1
      },
      filters: {
        specialization: specialization || null,
        location: location || null,
        minRating: minRatingNum
      },
      message: 'Veterinary doctors retrieved successfully'
    });

  } catch (error) {
    console.error('Get doctors error:', {
      error: error.message,
      userId: req.user?.id,
      filters: req.query,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to retrieve veterinary doctors' : error.message,
      code: 'GET_DOCTORS_ERROR'
    });
  }
};

// Production-ready user discovery for service providers
const getAvailableUsers = async (req, res) => {
  try {
    const providerId = req.user.id;
    const { page = 1, limit = 20, hasBooking = false, search } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));

    // Verify provider status
    const provider = await User.findById(providerId)
      .select('role serviceProviderProfile.status accountStatus');

    if (!provider || provider.role !== 'service_provider' || provider.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Invalid provider status',
        code: 'PROVIDER_ACCESS_DENIED'
      });
    }

    let userIds = [];

    if (hasBooking === 'true') {
      // Get users who have bookings with this provider
      const bookings = await Booking.find({
        provider: providerId,
        status: { $in: ['confirmed', 'in_progress', 'completed'] }
      }).distinct('customer');
      userIds = bookings;
    }

    // Build user query
    let userQuery = {
      role: 'user',
      accountStatus: 'active'
    };

    if (userIds.length > 0) {
      userQuery._id = { $in: userIds };
    }

    // Add search filter
    if (search) {
      userQuery.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (pageNum - 1) * limitNum;

    const [users, totalCount] = await Promise.all([
      User.find(userQuery)
        .select('name avatar email createdAt lastActiveAt')
        .sort({ lastActiveAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(userQuery)
    ]);

    // Get booking statistics for each user
    const usersWithBookingInfo = await Promise.all(
      users.map(async (user) => {
        try {
          const [bookingCount, lastBooking, totalSpent] = await Promise.all([
            Booking.countDocuments({
              customer: user._id,
              provider: providerId
            }),
            Booking.findOne({
              customer: user._id,
              provider: providerId
            }).sort({ createdAt: -1 }).select('createdAt status').lean(),
            Booking.aggregate([
              {
                $match: {
                  customer: user._id,
                  provider: providerId,
                  status: 'completed'
                }
              },
              {
                $group: {
                  _id: null,
                  total: { $sum: '$totalAmount' }
                }
              }
            ])
          ]);

          return {
            id: user._id,
            name: user.name,
            avatar: user.avatar,
            email: isProduction ? user.email.replace(/(.{2}).*(@.*)/, '$1***$2') : user.email, // Mask email in production
            joinedAt: user.createdAt,
            lastActive: user.lastActiveAt || user.createdAt,
            bookingCount,
            lastBooking: lastBooking ? {
              date: lastBooking.createdAt,
              status: lastBooking.status
            } : null,
            totalSpent: totalSpent[0]?.total || 0,
            isOnline: socketManager.isUserOnline(user._id.toString()),
            canMessage: bookingCount > 0 || hasBooking === 'true'
          };
        } catch (userError) {
          console.error('Error processing user data:', userError);
          return {
            id: user._id,
            name: user.name,
            avatar: user.avatar,
            error: 'Data unavailable'
          };
        }
      })
    );

    res.json({
      success: true,
      data: usersWithBookingInfo,
      pagination: {
        current: pageNum,
        pages: Math.ceil(totalCount / limitNum),
        total: totalCount,
        limit: limitNum,
        hasNext: skip + limitNum < totalCount,
        hasPrev: pageNum > 1
      },
      filters: {
        hasBooking: hasBooking === 'true',
        search: search || null
      },
      message: 'Users retrieved successfully'
    });

  } catch (error) {
    console.error('Get users error:', {
      error: error.message,
      providerId: req.user?.id,
      filters: req.query,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to retrieve users' : error.message,
      code: 'GET_USERS_ERROR'
    });
  }
};

// Production-ready Twilio token generation
const generateTwilioToken = async (req, res) => {
  try {
    const userId = req.user.id;
    const { roomName, participantId, callType = 'video' } = req.body;

    // Enhanced validation
    if (!participantId || !mongoose.Types.ObjectId.isValid(participantId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid participant ID is required',
        code: 'INVALID_PARTICIPANT'
      });
    }

    if (!['video', 'audio'].includes(callType)) {
      return res.status(400).json({
        success: false,
        message: 'Call type must be video or audio',
        code: 'INVALID_CALL_TYPE'
      });
    }

    // Validate conversation access
    const accessCheck = await validateConversationAccess(userId, participantId);
    if (!accessCheck.allowed) {
      return res.status(403).json({
        success: false,
        message: 'You cannot start a call with this user',
        code: 'CALL_ACCESS_DENIED'
      });
    }

    // Verify Twilio configuration
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_API_KEY || !process.env.TWILIO_API_SECRET) {
      console.error('Twilio configuration missing');
      return res.status(503).json({
        success: false,
        message: 'Video calling service temporarily unavailable',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Generate Twilio access token
    const twilio = require('twilio');
    const AccessToken = twilio.jwt.AccessToken;
    const VideoGrant = AccessToken.VideoGrant;

    const token = new AccessToken(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_API_KEY,
      process.env.TWILIO_API_SECRET,
      {
        identity: userId,
        ttl: 3600 // 1 hour expiry
      }
    );

    const videoGrant = new VideoGrant({
      room: roomName || generateRoomName(userId, participantId)
    });

    token.addGrant(videoGrant);

    res.json({
      success: true,
      data: {
        token: token.toJwt(),
        roomName: roomName || generateRoomName(userId, participantId),
        identity: userId,
        callType,
        participantId,
        expiresAt: new Date(Date.now() + 3600000) // 1 hour from now
      },
      message: 'Video call token generated successfully'
    });

  } catch (error) {
    console.error('Generate Twilio token error:', {
      error: error.message,
      userId: req.user?.id,
      participantId: req.body?.participantId,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({
      success: false,
      message: isProduction ? 'Failed to generate video call token' : error.message,
      code: 'TOKEN_GENERATION_ERROR'
    });
  }
};

// Fetch users for messaging
const getUsers = async (req, res) => {
  try {
    const { limit = 50, page = 1 } = req.query;
    const skip = (page - 1) * limit;
    const senderId = req.user.id;
    const sender = await User.findById(senderId).select('role');

    if (!sender) {
      return res.status(401).json({
        success: false,
        message: 'Sender not found',
        code: 'SENDER_NOT_FOUND'
      });
    }

    const users = await User.find({
      _id: { $ne: senderId },
      role: 'user',
      accountStatus: 'active'
    })
      .select('name email avatar isOnline lastActive location bookingCount')
      .limit(Number(limit))
      .skip(Number(skip))
      .lean();

    const formattedUsers = users.map(user => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      isOnline: user.isOnline || false,
      lastActive: user.lastActive || new Date().toISOString(),
      location: user.location,
      bookingCount: user.bookingCount || 0,
      canMessage: true
    }));

    res.status(200).json({
      success: true,
      data: formattedUsers,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: await User.countDocuments({
          _id: { $ne: senderId },
          role: 'user',
          accountStatus: 'active'
        })
      }
    });
  } catch (error) {
    console.error('Get users error:', {
      error: error.message,
      userId: req.user?.id,
      ip: req.ip,
      timestamp: new Date().toISOString()
    });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      code: 'FETCH_USERS_ERROR'
    });
  }
};

// Helper functions with production optimizations
const validateMessageInput = ({ recipientId, content, messageType, subject, priority }) => {
  const errors = [];

  if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
    errors.push({ field: 'recipientId', message: 'Valid recipient ID is required' });
  }

  if (!content || typeof content !== 'string') {
    errors.push({ field: 'content', message: 'Message content is required' });
  } else if (content.trim().length === 0) {
    errors.push({ field: 'content', message: 'Message cannot be empty' });
  } else if (content.length > 2000) {
    errors.push({ field: 'content', message: 'Message cannot exceed 2000 characters' });
  }

  if (messageType && ![
    'text', 'direct', 'booking_inquiry', 'service_inquiry', 'support', 'system',
    'automated', 'broadcast', 'notification', 'tracking_update', 'location_update',
    'progress_update', 'check_in', 'check_out', 'service_complete', 'payment_release',
    'emergency_alert', 'delay_notification', 'arrival_notification'
  ].includes(messageType)) {
    errors.push({ field: 'messageType', message: 'Invalid message type' });
  }

  if (subject && subject.length > 100) {
    errors.push({ field: 'subject', message: 'Subject cannot exceed 100 characters' });
  }

  if (priority && !['low', 'normal', 'high', 'urgent'].includes(priority)) {
    errors.push({ field: 'priority', message: 'Invalid priority level' });
  }

  return errors;
};

const validateCommunicationRules = async (senderRole, recipientRole, senderId, recipientId) => {
  const allowedCommunications = {
    user: ['service_provider', 'veterinary_doctor', 'admin'],
    service_provider: ['user', 'admin'],
    veterinary_doctor: ['user', 'admin'],
    admin: ['user', 'service_provider', 'veterinary_doctor']
  };

  const basicRuleCheck = allowedCommunications[senderRole]?.includes(recipientRole);

  if (!basicRuleCheck) {
    return {
      allowed: false,
      reason: `${senderRole} cannot send messages to ${recipientRole}`
    };
  }

  // Allow service providers to send initial messages to users without a booking (treated as service requests)
  if (senderRole === 'service_provider' && recipientRole === 'user') {
    const hasBooking = await checkBookingRelationship(senderId, recipientId);
    if (!hasBooking) {
      return {
        allowed: true, // Allow message as a service request
        isServiceRequest: true // Flag to indicate service request
      };
    }
  }

  // For user-provider communication, check booking relationship
  if (
    (senderRole === 'user' && recipientRole === 'service_provider') ||
    (senderRole === 'service_provider' && recipientRole === 'user')
  ) {
    const hasBooking = await checkBookingRelationship(senderId, recipientId);
    if (!hasBooking) {
      return {
        allowed: false,
        reason: 'Cannot send message without active booking relationship'
      };
    }
  }

  return { allowed: true };
};

const checkBookingRelationship = async (userId1, userId2) => {
  try {
    const booking = await Booking.findOne({
      $or: [
        { customer: userId1, provider: userId2 },
        { customer: userId2, provider: userId1 }
      ],
      status: { $in: ['confirmed', 'in_progress', 'completed'] }
    }).lean();

    return !!booking;
  } catch (error) {
    console.error('Error checking booking relationship:', error);
    return false;
  }
};

const validateConversationAccess = async (userId1, userId2) => {
  try {
    const [user1, user2] = await Promise.all([
      User.findById(userId1).select('role accountStatus').lean(),
      User.findById(userId2).select('role accountStatus').lean()
    ]);

    if (!user1 || !user2) {
      return { allowed: false, reason: 'User not found' };
    }

    if (user1.accountStatus !== 'active' || user2.accountStatus !== 'active') {
      return { allowed: false, reason: 'User account not active' };
    }

    // Admin can access any conversation
    if (user1.role === 'admin' || user2.role === 'admin') {
      return { allowed: true };
    }

    // Check role-based rules
    const rules = await validateCommunicationRules(user1.role, user2.role, userId1, userId2);
    return rules;
  } catch (error) {
    console.error('Error validating conversation access:', error);
    return { allowed: false, reason: 'Access validation failed' };
  }
};

const generateConversationId = (userId1, userId2) => {
  const sortedIds = [userId1, userId2].sort();
  return `conv_${sortedIds[0]}_${sortedIds[1]}`;
};

const generateRoomName = (userId1, userId2) => {
  const sortedIds = [userId1, userId2].sort();
  return `room_${sortedIds[0]}_${sortedIds[1]}_${Date.now()}`;
};

module.exports = {
  sendMessage,
  getConversation,
  getUserConversations,
  getAvailableProviders,
  getAvailableDoctors,
  getAvailableUsers,
  generateTwilioToken,
  getUsers
};