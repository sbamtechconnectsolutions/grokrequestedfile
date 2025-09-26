// models/Notification.js - User Notifications Model
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // User who receives the notification
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true
  },

  // Notification content
  type: {
    type: String,
    required: [true, 'Notification type is required'],
    enum: [
      'booking', 'booking_confirmed', 'booking_cancelled', 'booking_reminder',
      'message', 'new_message', 'message_reply',
      'payment', 'payment_success', 'payment_failed', 'payment_reminder',
      'system', 'system_update', 'maintenance', 'security_alert',
      'marketing', 'promotion', 'newsletter',
      'pet', 'pet_health_reminder', 'vaccination_reminder', 'appointment_reminder',
      'review', 'review_request', 'review_received',
      'order', 'order_confirmed', 'order_shipped', 'order_delivered',
      'account', 'profile_update', 'password_change', 'email_verified',
      'service', 'service_provider_approved', 'service_listed',
      'admin', 'content_approved', 'content_rejected'
    ],
    index: true
  },

  title: {
    type: String,
    required: [true, 'Notification title is required'],
    maxlength: [100, 'Title cannot exceed 100 characters']
  },

  message: {
    type: String,
    required: [true, 'Notification message is required'],
    maxlength: [500, 'Message cannot exceed 500 characters']
  },

  // Rich content
  content: {
    subtitle: String,
    description: String,
    imageUrl: String,
    actionUrl: String,
    actionText: String
  },

  // Related entities
  relatedEntity: {
    type: {
      type: String,
      enum: ['booking', 'order', 'message', 'user', 'pet', 'service', 'payment', 'review']
    },
    id: mongoose.Schema.Types.ObjectId,
    data: mongoose.Schema.Types.Mixed // Additional data specific to the entity
  },

  // Notification status
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },

  readAt: {
    type: Date
  },

  // Priority level
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal',
    index: true
  },

  // Delivery channels
  channels: {
    inApp: { 
      sent: { type: Boolean, default: false },
      sentAt: Date 
    },
    email: { 
      sent: { type: Boolean, default: false },
      sentAt: Date,
      emailId: String // Email service provider ID
    },
    sms: { 
      sent: { type: Boolean, default: false },
      sentAt: Date,
      smsId: String // SMS service provider ID
    },
    push: { 
      sent: { type: Boolean, default: false },
      sentAt: Date,
      pushId: String // Push notification service ID
    }
  },

  // Scheduling
  scheduledFor: {
    type: Date,
    index: true
  },

  // Expiration
  expiresAt: {
    type: Date,
    index: true
  },

  // Group notifications together
  groupId: {
    type: String,
    index: true
  },

  // Metadata
  metadata: {
    source: String, // 'system', 'user', 'service', etc.
    campaign: String, // For marketing notifications
    template: String, // Template used
    version: String // Template version
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ userId: 1, type: 1 });
notificationSchema.index({ userId: 1, priority: 1, createdAt: -1 });
notificationSchema.index({ scheduledFor: 1, 'channels.inApp.sent': 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Virtual for time since created
notificationSchema.virtual('timeAgo').get(function() {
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

// Virtual for is urgent
notificationSchema.virtual('isUrgent').get(function() {
  return this.priority === 'urgent';
});

// Pre-save middleware
notificationSchema.pre('save', function(next) {
  // Mark in-app notification as sent by default
  if (!this.channels.inApp.sent) {
    this.channels.inApp.sent = true;
    this.channels.inApp.sentAt = new Date();
  }
  
  // Set default expiration for certain types
  if (!this.expiresAt) {
    switch (this.type) {
      case 'marketing':
      case 'promotion':
        this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
        break;
      case 'booking_reminder':
      case 'appointment_reminder':
        this.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
        break;
      default:
        this.expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90 days
    }
  }
  
  next();
});

// Instance methods
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

notificationSchema.methods.markAsSent = function(channel) {
  if (this.channels[channel]) {
    this.channels[channel].sent = true;
    this.channels[channel].sentAt = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

notificationSchema.methods.isExpired = function() {
  return this.expiresAt && new Date() > this.expiresAt;
};

// Static methods
notificationSchema.statics.createNotification = async function(userId, type, title, message, options = {}) {
  const notification = new this({
    userId,
    type,
    title,
    message,
    ...options
  });
  
  return await notification.save();
};

notificationSchema.statics.markAllAsRead = async function(userId) {
  return await this.updateMany(
    { userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
};

notificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({ userId, isRead: false });
};

notificationSchema.statics.getByType = async function(userId, type, limit = 10) {
  return await this.find({ userId, type })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

notificationSchema.statics.cleanupExpired = async function() {
  const result = await this.deleteMany({
    expiresAt: { $lt: new Date() }
  });
  
  console.log(`Cleaned up ${result.deletedCount} expired notifications`);
  return result;
};

notificationSchema.statics.getRecentNotifications = async function(userId, limit = 20) {
  return await this.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('relatedEntity.id')
    .lean();
};

notificationSchema.statics.getNotificationsByPriority = async function(userId, priority, limit = 10) {
  return await this.find({ userId, priority })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

// Compound static method for dashboard
notificationSchema.statics.getDashboardStats = async function(userId) {
  const stats = await this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        unread: { $sum: { $cond: ['$isRead', 0, 1] } },
        urgent: { $sum: { $cond: [{ $eq: ['$priority', 'urgent'] }, 1, 0] } },
        byType: {
          $push: {
            type: '$type',
            isRead: '$isRead'
          }
        }
      }
    }
  ]);
  
  const result = stats[0] || { total: 0, unread: 0, urgent: 0, byType: [] };
  
  // Count by type
  const typeCounts = {};
  result.byType.forEach(item => {
    if (!typeCounts[item.type]) {
      typeCounts[item.type] = { total: 0, unread: 0 };
    }
    typeCounts[item.type].total++;
    if (!item.isRead) {
      typeCounts[item.type].unread++;
    }
  });
  
  return {
    total: result.total,
    unread: result.unread,
    urgent: result.urgent,
    byType: typeCounts
  };
};

module.exports = mongoose.model('Notification', notificationSchema);