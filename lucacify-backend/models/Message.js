// File: C:\LUCACIFY PROJECT\lucacify-backend\models\Message.js
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  // Sender and recipient
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Sender ID is required'],
    index: true
  },

  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient ID is required'],
    index: true
  },

  // Message content
  subject: {
    type: String,
    maxlength: [100, 'Subject cannot exceed 100 characters'],
    trim: true
  },

  message: {
    type: String,
    required: [true, 'Message content is required'],
    maxlength: [2000, 'Message cannot exceed 2000 characters'],
    trim: true
  },

  // ENHANCED: Message type with track-specific types
  type: {
    type: String,
    enum: [
      'text', // Added to match frontend and validateMessageInput
      'direct', 'booking_inquiry', 'service_inquiry', 'support',
      'system', 'automated', 'broadcast', 'notification',
      // Track-specific types
      'tracking_update', 'location_update', 'progress_update',
      'check_in', 'check_out', 'service_complete', 'payment_release',
      'emergency_alert', 'delay_notification', 'arrival_notification'
    ],
    default: 'direct',
    index: true
  },

  // Message status
  status: {
    type: String,
    enum: ['sent', 'delivered', 'read', 'archived', 'deleted'],
    default: 'sent',
    index: true
  },

  isRead: {
    type: Boolean,
    default: false,
    index: true
  },

  readAt: {
    type: Date
  },

  // Attachments
  attachments: [{
    filename: { type: String, required: true },
    originalName: String,
    url: { type: String, required: true },
    mimeType: String,
    size: Number, // in bytes
    uploadedAt: { type: Date, default: Date.now }
  }],

  // ENHANCED: Related entities with track-specific data
  relatedEntity: {
    type: {
      type: String,
      enum: ['booking', 'service', 'order', 'pet', 'review', 'location', 'progress']
    },
    id: mongoose.Schema.Types.ObjectId,
    data: mongoose.Schema.Types.Mixed
  },

  // ENHANCED: Track-specific data
  trackingData: {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    bookingNumber: String,
    currentLocation: String,
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: [Number] // [longitude, latitude]
    },
    milestone: String,
    progressPercentage: Number,
    estimatedArrival: Date,
    actualArrival: Date,
    delayMinutes: Number,
    serviceStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'en_route', 'arrived', 'in_progress', 'completed', 'cancelled']
    },
    updateType: {
      type: String,
      enum: ['location', 'progress', 'status', 'arrival', 'completion', 'delay', 'emergency']
    }
  },

  // Thread/conversation management
  conversationId: {
    type: String,
    index: true
  },

  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message'
  },

  threadId: {
    type: String,
    index: true
  },

  // Priority and flags
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },

  isImportant: {
    type: Boolean,
    default: false
  },

  isArchived: {
    type: Boolean,
    default: false
  },

  isSpam: {
    type: Boolean,
    default: false
  },

  // ENHANCED: Track-specific flags
  isTrackingUpdate: {
    type: Boolean,
    default: false,
    index: true
  },

  requiresResponse: {
    type: Boolean,
    default: false
  },

  isEmergency: {
    type: Boolean,
    default: false,
    index: true
  },

  // Delivery tracking
  deliveryStatus: {
    sent: { type: Boolean, default: true },
    delivered: { type: Boolean, default: false },
    deliveredAt: Date,
    failureReason: String,
    // ENHANCED: Multi-channel delivery
    channels: {
      push: { sent: Boolean, delivered: Boolean, deliveredAt: Date },
      sms: { sent: Boolean, delivered: Boolean, deliveredAt: Date },
      email: { sent: Boolean, delivered: Boolean, deliveredAt: Date },
      inApp: { sent: Boolean, delivered: Boolean, deliveredAt: Date }
    }
  },

  // ENHANCED: Response tracking
  responseTracking: {
    expectedResponseTime: Number, // in minutes
    responseTime: Number, // actual response time in minutes
    isOverdue: { type: Boolean, default: false },
    remindersSent: { type: Number, default: 0 },
    lastReminderAt: Date
  },

  // Metadata
  metadata: {
    userAgent: String,
    ipAddress: String,
    source: String, // 'web', 'mobile', 'api', 'tracking_system'
    messageId: String, // External message ID if from email/SMS
    campaign: String, // For marketing messages
    // ENHANCED: Track-specific metadata
    trackingSessionId: String,
    deviceLocation: {
      accuracy: Number,
      altitude: Number,
      speed: Number,
      heading: Number
    },
    batteryLevel: Number,
    networkQuality: String,
    automaticallyGenerated: Boolean
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ENHANCED: Additional indexes for track features
messageSchema.index({ senderId: 1, createdAt: -1 });
messageSchema.index({ recipientId: 1, createdAt: -1 });
messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ recipientId: 1, isRead: 1 });
messageSchema.index({ senderId: 1, recipientId: 1, createdAt: -1 });
messageSchema.index({ threadId: 1, createdAt: 1 });
messageSchema.index({ 'trackingData.bookingId': 1, type: 1 });
messageSchema.index({ isTrackingUpdate: 1, createdAt: -1 });
messageSchema.index({ isEmergency: 1, isRead: 1 });
messageSchema.index({ 'trackingData.coordinates': '2dsphere' });

// Compound indexes for common queries
messageSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
messageSchema.index({ senderId: 1, type: 1, createdAt: -1 });
messageSchema.index({ 'trackingData.bookingId': 1, isTrackingUpdate: 1, createdAt: -1 });

// Virtual for message preview (truncated message)
messageSchema.virtual('preview').get(function() {
  if (this.message.length <= 100) {
    return this.message;
  }
  return this.message.substring(0, 100) + '...';
});

// Virtual for conversation participants
messageSchema.virtual('participants').get(function() {
  return [this.senderId, this.recipientId];
});

// ENHANCED: Virtual for tracking status
messageSchema.virtual('trackingStatus').get(function() {
  if (!this.isTrackingUpdate || !this.trackingData) return null;
  
  return {
    type: this.trackingData.updateType,
    status: this.trackingData.serviceStatus,
    location: this.trackingData.currentLocation,
    progress: this.trackingData.progressPercentage,
    isDelayed: this.trackingData.delayMinutes > 0,
    delayMinutes: this.trackingData.delayMinutes || 0
  };
});

// Virtual for time since sent
messageSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return this.createdAt.toLocaleDateString();
});

// ENHANCED: Virtual for urgency level
messageSchema.virtual('urgencyLevel').get(function() {
  if (this.isEmergency) return 'emergency';
  if (this.priority === 'urgent') return 'urgent';
  if (this.isTrackingUpdate && this.trackingData?.delayMinutes > 30) return 'high';
  if (this.requiresResponse && this.responseTracking?.isOverdue) return 'high';
  return this.priority;
});

// Pre-save middleware
messageSchema.pre('save', function(next) {
  // Generate conversation ID if not exists
  if (!this.conversationId) {
    const participants = [this.senderId.toString(), this.recipientId.toString()].sort();
    this.conversationId = `conv_${participants.join('_')}`; // Updated to match communicationController.js
  }
  
  // Generate thread ID for related messages
  if (!this.threadId && this.relatedEntity?.id) {
    this.threadId = `${this.relatedEntity.type}_${this.relatedEntity.id}`;
  }
  
  // ENHANCED: Set tracking-specific thread ID
  if (!this.threadId && this.trackingData?.bookingId) {
    this.threadId = `booking_${this.trackingData.bookingId}`;
  }
  
  // Mark as tracking update if tracking data exists
  if (this.trackingData && Object.keys(this.trackingData).length > 0) {
    this.isTrackingUpdate = true;
  }
  
  // Set emergency flag for certain tracking updates
  if (this.type === 'emergency_alert' || this.trackingData?.updateType === 'emergency') {
    this.isEmergency = true;
    this.priority = 'urgent';
    this.requiresResponse = true;
  }
  
  // Calculate response time if this is a response to a previous message
  if (this.replyTo && this.responseTracking) {
    // This would be calculated based on the original message timestamp
    // Implementation depends on your specific requirements
  }
  
  // Mark as delivered when saved
  if (!this.deliveryStatus.delivered) {
    this.deliveryStatus.delivered = true;
    this.deliveryStatus.deliveredAt = new Date();
  }
  
  next();
});

// Post-save middleware (for notifications, etc.)
messageSchema.post('save', async function(doc, next) {
  try {
    // Create notification for recipient (if not a system message)
    if (doc.type !== 'system' && doc.type !== 'automated') {
      const Notification = require('./Notification');
      
      // ENHANCED: Different notification priorities for tracking updates
      let notificationPriority = 'normal';
      if (doc.isEmergency) notificationPriority = 'urgent';
      else if (doc.isTrackingUpdate) notificationPriority = 'high';
      
      await Notification.createNotification(
        doc.recipientId,
        doc.isTrackingUpdate ? 'tracking_update' : 'new_message',
        doc.isTrackingUpdate ? 'Service Update' : 'New Message',
        doc.preview,
        {
          priority: notificationPriority,
          relatedEntity: {
            type: 'message',
            id: doc._id,
            data: {
              senderId: doc.senderId,
              subject: doc.subject,
              trackingData: doc.trackingData,
              isTrackingUpdate: doc.isTrackingUpdate
            }
          },
          content: {
            actionUrl: doc.isTrackingUpdate ? 
              `/track/${doc.trackingData?.bookingNumber || doc.trackingData?.bookingId}` :
              `/messages/${doc.conversationId}`,
            actionText: doc.isTrackingUpdate ? 'View Tracking' : 'View Message'
          }
        }
      );
    }
    
    // ENHANCED: Real-time updates for tracking messages
    if (doc.isTrackingUpdate && doc.trackingData?.bookingId) {
      // Emit real-time update (WebSocket)
      // WebSocketService.emit(`booking_${doc.trackingData.bookingId}`, {
      //   type: 'tracking_update',
      //   message: doc,
      //   trackingData: doc.trackingData
      // });
    }
    
    next();
  } catch (error) {
    console.error('Error creating message notification:', error);
    next(); // Don't fail the message save if notification fails
  }
});

// ENHANCED: Instance methods with track features
messageSchema.methods.markAsRead = async function() {
  if (!this.isRead) {
    this.isRead = true;
    this.readAt = new Date();
    this.status = 'read';
    
    // ENHANCED: Calculate response time for tracking updates
    if (this.isTrackingUpdate && this.requiresResponse) {
      const responseTime = Math.round((new Date() - this.createdAt) / (1000 * 60));
      this.responseTracking = this.responseTracking || {};
      this.responseTracking.responseTime = responseTime;
      this.responseTracking.isOverdue = responseTime > (this.responseTracking.expectedResponseTime || 60);
    }
    
    return await this.save();
  }
  return this;
};

messageSchema.methods.archive = async function() {
  this.isArchived = true;
  return await this.save();
};

messageSchema.methods.markAsSpam = async function() {
  this.isSpam = true;
  this.isArchived = true;
  return await this.save();
};

messageSchema.methods.addAttachment = function(filename, originalName, url, mimeType, size) {
  this.attachments.push({
    filename,
    originalName,
    url,
    mimeType,
    size
  });
  return this.save();
};

// ENHANCED: Track-specific instance methods
messageSchema.methods.updateTrackingData = function(trackingUpdate) {
  this.trackingData = { ...this.trackingData, ...trackingUpdate };
  this.isTrackingUpdate = true;
  return this.save();
};

messageSchema.methods.markAsEmergency = function() {
  this.isEmergency = true;
  this.priority = 'urgent';
  this.requiresResponse = true;
  return this.save();
};

messageSchema.methods.sendReminder = async function() {
  if (this.requiresResponse && !this.isRead) {
    this.responseTracking = this.responseTracking || {};
    this.responseTracking.remindersSent = (this.responseTracking.remindersSent || 0) + 1;
    this.responseTracking.lastReminderAt = new Date();
    
    // Create reminder message
    const reminderMessage = new this.constructor({
      senderId: this.senderId,
      recipientId: this.recipientId,
      message: `Reminder: ${this.subject || 'Previous message'} requires your attention.`,
      type: 'system',
      priority: 'high',
      replyTo: this._id,
      conversationId: this.conversationId,
      threadId: this.threadId
    });
    
    await reminderMessage.save();
    return await this.save();
  }
  return this;
};

messageSchema.methods.getConversationMessages = async function(limit = 50) {
  return await this.constructor.find({
    conversationId: this.conversationId
  })
  .populate('senderId recipientId', 'name avatar')
  .sort({ createdAt: -1 })
  .limit(limit)
  .lean();
};

// ENHANCED: Static methods with track features
messageSchema.statics.getConversation = async function(userId1, userId2, limit = 50, page = 1) {
  const participants = [userId1.toString(), userId2.toString()].sort();
  const conversationId = `conv_${participants.join('_')}`; // Updated to match communicationController.js
  const skip = (page - 1) * limit;
  
  return await this.find({ conversationId })
    .populate('senderId recipientId', 'name avatar email')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .lean();
};

messageSchema.statics.getUserConversations = async function(userId, limit = 20) {
  const conversations = await this.aggregate([
    {
      $match: {
        $or: [
          { senderId: mongoose.Types.ObjectId(userId) },
          { recipientId: mongoose.Types.ObjectId(userId) }
        ],
        isArchived: false
      }
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $group: {
        _id: '$conversationId',
        lastMessage: { $first: '$$ROOT' },
        unreadCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$recipientId', mongoose.Types.ObjectId(userId)] },
                  { $eq: ['$isRead', false] }
                ]
              },
              1,
              0
            ]
          }
        },
        totalMessages: { $sum: 1 },
        // ENHANCED: Track-specific aggregations
        trackingUpdates: {
          $sum: { $cond: [{ $eq: ['$isTrackingUpdate', true] }, 1, 0] }
        },
        emergencyMessages: {
          $sum: { $cond: [{ $eq: ['$isEmergency', true] }, 1, 0] }
        },
        overdueResponses: {
          $sum: { $cond: [{ $eq: ['$responseTracking.isOverdue', true] }, 1, 0] }
        }
      }
    },
    {
      $sort: { 'lastMessage.createdAt': -1 }
    },
    {
      $limit: limit
    }
  ]);
  
  // Populate user details
  await this.populate(conversations, {
    path: 'lastMessage.senderId lastMessage.recipientId',
    select: 'name avatar email'
  });
  
  return conversations;
};

messageSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({
    recipientId: userId,
    isRead: false,
    isArchived: false
  });
};

// ENHANCED: Get tracking-specific unread count
messageSchema.statics.getUnreadTrackingCount = async function(userId) {
  return await this.countDocuments({
    recipientId: userId,
    isRead: false,
    isTrackingUpdate: true,
    isArchived: false
  });
};

messageSchema.statics.getEmergencyMessages = async function(userId) {
  return await this.find({
    recipientId: userId,
    isEmergency: true,
    isRead: false,
    isArchived: false
  })
  .populate('senderId', 'name avatar phone')
  .sort({ createdAt: -1 })
  .limit(10);
};

messageSchema.statics.markConversationAsRead = async function(conversationId, userId) {
  return await this.updateMany(
    {
      conversationId,
      recipientId: userId,
      isRead: false
    },
    {
      isRead: true,
      readAt: new Date(),
      status: 'read'
    }
  );
};

messageSchema.statics.sendMessage = async function(senderId, recipientId, message, options = {}) {
  const messageDoc = new this({
    senderId,
    recipientId,
    message,
    subject: options.subject,
    type: options.type || 'direct',
    priority: options.priority || 'normal',
    relatedEntity: options.relatedEntity,
    trackingData: options.trackingData,
    requiresResponse: options.requiresResponse,
    metadata: options.metadata
  });
  
  return await messageDoc.save();
};

// ENHANCED: Send tracking-specific messages
messageSchema.statics.sendTrackingUpdate = async function(bookingId, senderId, recipientId, updateData, options = {}) {
  const trackingMessage = new this({
    senderId,
    recipientId,
    message: updateData.message,
    type: updateData.type || 'tracking_update',
    priority: updateData.priority || 'normal',
    isTrackingUpdate: true,
    trackingData: {
      bookingId,
      bookingNumber: updateData.bookingNumber,
      currentLocation: updateData.currentLocation,
      coordinates: updateData.coordinates,
      milestone: updateData.milestone,
      progressPercentage: updateData.progressPercentage,
      serviceStatus: updateData.serviceStatus,
      updateType: updateData.updateType,
      estimatedArrival: updateData.estimatedArrival,
      actualArrival: updateData.actualArrival,
      delayMinutes: updateData.delayMinutes
    },
    metadata: {
      ...options.metadata,
      automaticallyGenerated: true,
      source: 'tracking_system'
    }
  });
  
  return await trackingMessage.save();
};

messageSchema.statics.getBookingMessages = async function(bookingId, limit = 50) {
  return await this.find({
    'trackingData.bookingId': bookingId
  })
  .populate('senderId recipientId', 'name avatar')
  .sort({ createdAt: -1 })
  .limit(limit);
};

messageSchema.statics.searchMessages = async function(userId, query, options = {}) {
  const searchQuery = {
    $or: [
      { senderId: userId },
      { recipientId: userId }
    ],
    $text: { $search: query },
    isArchived: false
  };
  
  if (options.type) {
    searchQuery.type = options.type;
  }
  
  if (options.isTrackingUpdate !== undefined) {
    searchQuery.isTrackingUpdate = options.isTrackingUpdate;
  }
  
  if (options.dateFrom || options.dateTo) {
    searchQuery.createdAt = {};
    if (options.dateFrom) searchQuery.createdAt.$gte = new Date(options.dateFrom);
    if (options.dateTo) searchQuery.createdAt.$lte = new Date(options.dateTo);
  }
  
  return await this.find(searchQuery)
    .populate('senderId recipientId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(options.limit || 50)
    .lean();
};

messageSchema.statics.getMessageStats = async function(userId) {
  const stats = await this.aggregate([
    {
      $match: {
        $or: [
          { senderId: mongoose.Types.ObjectId(userId) },
          { recipientId: mongoose.Types.ObjectId(userId) }
        ]
      }
    },
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        sentMessages: {
          $sum: { $cond: [{ $eq: ['$senderId', mongoose.Types.ObjectId(userId)] }, 1, 0] }
        },
        receivedMessages: {
          $sum: { $cond: [{ $eq: ['$recipientId', mongoose.Types.ObjectId(userId)] }, 1, 0] }
        },
        unreadMessages: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$recipientId', mongoose.Types.ObjectId(userId)] },
                  { $eq: ['$isRead', false] }
                ]
              },
              1,
              0
            ]
          }
        },
        // ENHANCED: Track-specific stats
        trackingMessages: {
          $sum: { $cond: [{ $eq: ['$isTrackingUpdate', true] }, 1, 0] }
        },
        emergencyMessages: {
          $sum: { $cond: [{ $eq: ['$isEmergency', true] }, 1, 0] }
        },
        overdueResponses: {
          $sum: { $cond: [{ $eq: ['$responseTracking.isOverdue', true] }, 1, 0] }
        },
        averageResponseTime: { $avg: '$responseTracking.responseTime' }
      }
    }
  ]);
  
  return stats[0] || {
    totalMessages: 0,
    sentMessages: 0,
    receivedMessages: 0,
    unreadMessages: 0,
    trackingMessages: 0,
    emergencyMessages: 0,
    overdueResponses: 0,
    averageResponseTime: 0
  };
};

// Text index for search functionality
messageSchema.index({ message: 'text', subject: 'text' });

module.exports = mongoose.model('Message', messageSchema);