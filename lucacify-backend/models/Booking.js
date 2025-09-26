// models/Booking.js - Enhanced Service Bookings with Tracking Features
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  // Booking Reference
  bookingNumber: {
    type: String,
    unique: true,
    required: true
  },

  // Parties Involved
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Customer is required'],
    index: true
  },

  provider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Service provider is required'],
    index: true
  },

  service: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: [true, 'Service is required']
  },

  // Pet Information
  pets: [{
    pet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pet',
      required: true
    },
    specialInstructions: String,
    medicalNotes: String
  }],

  // Booking Details
  scheduledDate: {
    type: Date,
    required: [true, 'Scheduled date is required'],
    index: true
  },

  startTime: {
    type: String, // "09:00"
    required: [true, 'Start time is required']
  },

  endTime: {
    type: String, // "17:00"
    required: [true, 'End time is required']
  },

  duration: {
    type: Number, // in minutes
    required: true
  },

  // ENHANCED: Actual service timing for tracking
  actualStartTime: Date,
  actualEndTime: Date,
  actualDuration: Number, // in minutes

  // Pricing
  pricing: {
    basePrice: { type: Number, required: true },
    travelFee: { type: Number, default: 0 },
    additionalServices: [{
      name: String,
      price: Number
    }],
    discount: {
      type: Number,
      default: 0
    },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    tax: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 }
  },

  // Location
  location: {
    type: {
      type: String,
      enum: ['customer_home', 'provider_location', 'pickup_delivery', 'online'],
      required: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
      coordinates: {
        type: {
          type: String,
          enum: ['Point'],
          default: 'Point'
        },
        coordinates: [Number] // [longitude, latitude]
      }
    },
    instructions: String, // "Ring doorbell twice", "Gate code: 1234"
    contactNumber: String
  },

  // ENHANCED: Real-time location tracking
  currentLocation: {
    type: String,
    default: 'Location updating...'
  },
  currentCoordinates: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: [Number] // [longitude, latitude]
  },
  lastLocationUpdate: {
    type: Date,
    default: Date.now
  },
  locationHistory: [{
    location: String,
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: [Number]
    },
    timestamp: { type: Date, default: Date.now },
    accuracy: Number // GPS accuracy in meters
  }],

  // Status Management
  status: {
    type: String,
    enum: [
      'pending',      // Waiting for provider approval
      'confirmed',    // Provider confirmed
      'in_progress',  // Service is ongoing
      'completed',    // Service completed
      'cancelled',    // Cancelled by customer
      'declined',     // Declined by provider
      'no_show',      // Customer didn't show up
      'expired'       // Booking expired
    ],
    default: 'pending',
    index: true
  },

  // ENHANCED: Detailed status history with more metadata
  statusHistory: [{
    status: String,
    timestamp: { type: Date, default: Date.now },
    reason: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: String,
    metadata: {
      location: String,
      deviceInfo: String,
      ipAddress: String
    }
  }],

  // Communication
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000
    },
    timestamp: { type: Date, default: Date.now },
    isRead: { type: Boolean, default: false },
    attachments: [String] // URLs to images/documents
  }],

  // ENHANCED: Communication tracking metrics
  lastCommunication: Date,
  communicationCount: { type: Number, default: 0 },
  responseTime: {
    averageCustomerResponse: Number, // in minutes
    averageProviderResponse: Number, // in minutes
    lastResponseTime: Number
  },

  // ENHANCED: Advanced service tracking with milestones
  serviceProgress: [{
    milestone: String,
    completed: { type: Boolean, default: false },
    timestamp: Date,
    notes: String,
    images: [String], // Progress photos
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    estimatedDuration: Number, // in minutes
    actualDuration: Number
  }],

  // ENHANCED: Quality and performance tracking
  qualityMetrics: {
    punctuality: {
      scheduledArrival: Date,
      actualArrival: Date,
      delayMinutes: Number,
      delayReason: String
    },
    efficiency: {
      estimatedDuration: Number,
      actualDuration: Number,
      efficiencyRating: Number // 1-5 scale
    },
    communication: {
      responseRate: Number, // percentage
      clarityRating: Number, // 1-5 scale
      professionalism: Number // 1-5 scale
    }
  },

  // Check-in/Check-out
  checkIn: {
    timestamp: Date,
    location: {
      coordinates: [Number],
      address: String
    },
    notes: String,
    photos: [String],
    verification: {
      method: {
        type: String,
        enum: ['gps', 'qr_code', 'photo', 'manual']
      },
      verified: { type: Boolean, default: false },
      verificationData: mongoose.Schema.Types.Mixed
    }
  },

  checkOut: {
    timestamp: Date,
    location: {
      coordinates: [Number],
      address: String
    },
    notes: String,
    photos: [String],
    serviceReport: {
      completedTasks: [String],
      petCondition: String,
      recommendations: String,
      nextServiceSuggestion: Date,
      qualityScore: Number // 1-10 scale
    },
    verification: {
      method: {
        type: String,
        enum: ['gps', 'qr_code', 'photo', 'manual']
      },
      verified: { type: Boolean, default: false },
      customerSignature: String // base64 encoded signature
    }
  },

  // ENHANCED: Payment tracking with detailed history
  payment: {
    method: {
      type: String,
      enum: ['card', 'bank_transfer', 'wallet', 'cash', 'flutterwave'],
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded', 'held', 'released'],
      default: 'pending',
      index: true
    },
    transactionId: String,
    paymentReference: String,
    paidAt: Date,
    refundAmount: Number,
    refundReason: String,
    refundedAt: Date,
    paymentProvider: {
      type: String,
      enum: ['flutterwave', 'stripe', 'paypal', 'cash'],
      default: 'flutterwave'
    },
    // ENHANCED: Payment timeline tracking
    paymentHistory: [{
      action: {
        type: String,
        enum: ['initiated', 'processing', 'completed', 'failed', 'refunded', 'held', 'released']
      },
      amount: Number,
      timestamp: { type: Date, default: Date.now },
      reference: String,
      notes: String
    }],
    escrowReleaseDate: Date,
    paymentReleasedAt: Date
  },

  // Cancellation Information
  cancellation: {
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: {
      type: String,
      enum: [
        'schedule_conflict',
        'emergency',
        'weather',
        'pet_health',
        'provider_unavailable',
        'customer_request',
        'other'
      ]
    },
    customReason: String,
    cancelledAt: Date,
    refundPolicy: String,
    refundAmount: Number,
    cancellationFee: Number
  },

  // ENHANCED: Comprehensive review system
  customerReview: {
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000 },
    reviewedAt: Date,
    images: [String],
    categories: {
      communication: { type: Number, min: 1, max: 5 },
      punctuality: { type: Number, min: 1, max: 5 },
      quality: { type: Number, min: 1, max: 5 },
      professionalism: { type: Number, min: 1, max: 5 },
      value: { type: Number, min: 1, max: 5 }
    },
    wouldRecommend: Boolean,
    helpfulVotes: { type: Number, default: 0 }
  },

  providerReview: {
    rating: { type: Number, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000 },
    reviewedAt: Date,
    petBehaviorNotes: String,
    categories: {
      cooperation: { type: Number, min: 1, max: 5 },
      petCare: { type: Number, min: 1, max: 5 },
      communication: { type: Number, min: 1, max: 5 },
      preparation: { type: Number, min: 1, max: 5 }
    }
  },

  // Special Requirements
  requirements: {
    petVaccination: { type: Boolean, default: false },
    ownerPresence: { type: Boolean, default: false },
    specialEquipment: [String],
    allergies: [String],
    medicalConditions: [String],
    behavioralNotes: String
  },

  // Emergency Information
  emergencyContact: {
    name: String,
    phone: String,
    relationship: String
  },

  veterinaryContact: {
    clinicName: String,
    phone: String,
    address: String
  },

  // ENHANCED: Smart reminders and notifications
  reminders: [{
    type: {
      type: String,
      enum: ['24h_before', '2h_before', '30m_before', 'custom', 'location_based']
    },
    scheduledTime: Date,
    sent: { type: Boolean, default: false },
    sentAt: Date,
    deliveryStatus: {
      type: String,
      enum: ['pending', 'delivered', 'failed', 'read']
    },
    channel: {
      type: String,
      enum: ['push', 'sms', 'email', 'in_app']
    }
  }],

  // Recurring Booking Information
  recurring: {
    isRecurring: { type: Boolean, default: false },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'bi_weekly', 'monthly']
    },
    endDate: Date,
    parentBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    nextBooking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    }
  },

  // Additional Information
  notes: {
    customer: String,
    provider: String,
    internal: String // Admin notes
  },

  // ENHANCED: Comprehensive service report
  serviceReport: {
    summary: String,
    completedTasks: [{
      task: String,
      completed: Boolean,
      notes: String,
      timeSpent: Number, // in minutes
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard']
      }
    }],
    petPhotos: [String],
    recommendations: String,
    followUpNeeded: Boolean,
    nextServiceDate: Date,
    overallSatisfaction: Number, // 1-10 scale
    issuesEncountered: [String],
    materialsUsed: [String]
  },

  // ENHANCED: Analytics and tracking metadata
  metadata: {
    source: {
      type: String,
      enum: ['web', 'mobile', 'admin', 'api'],
      default: 'web'
    },
    deviceInfo: String,
    ipAddress: String,
    userAgent: String,
    trackingId: String, // Unique ID for analytics tracking
    campaignSource: String,
    referrer: String,
    estimatedDuration: Number, // Initial estimate in minutes
    actualDuration: Number, // Final duration in minutes
    efficiencyRatio: Number, // actual/estimated
    completionPhotos: [String],
    gpsAccuracy: Number,
    batteryLevel: Number, // Provider's device battery during service
    networkQuality: String
  },

  // ENHANCED: AI and automation insights
  insights: {
    riskScore: Number, // 0-100, higher = more risk
    recommendedActions: [String],
    predictedDuration: Number,
    satisfactionPrediction: Number,
    automatedFlags: [String],
    mlModelVersion: String
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// ENHANCED: Additional indexes for tracking performance
bookingSchema.index({ customer: 1, status: 1 });
bookingSchema.index({ provider: 1, status: 1 });
bookingSchema.index({ scheduledDate: 1 });
bookingSchema.index({ status: 1, scheduledDate: 1 });
bookingSchema.index({ bookingNumber: 1 });
bookingSchema.index({ 'payment.status': 1 });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ 'currentCoordinates': '2dsphere' });
bookingSchema.index({ 'metadata.trackingId': 1 });
bookingSchema.index({ actualStartTime: 1, actualEndTime: 1 });
bookingSchema.index({ 'qualityMetrics.punctuality.delayMinutes': 1 });

// Virtual for booking duration in hours
bookingSchema.virtual('durationHours').get(function() {
  return (this.duration / 60).toFixed(1);
});

// Virtual for total cost with fees
bookingSchema.virtual('totalCost').get(function() {
  return this.pricing.totalAmount + this.pricing.tax + this.pricing.platformFee;
});

// Virtual for booking date display
bookingSchema.virtual('bookingDateDisplay').get(function() {
  const date = this.scheduledDate.toLocaleDateString();
  return `${date} ${this.startTime} - ${this.endTime}`;
});

// ENHANCED: New virtuals for tracking
bookingSchema.virtual('progressPercentage').get(function() {
  if (this.status === 'completed') return 100;
  if (this.status === 'cancelled') return 0;
  
  if (this.status === 'in_progress' && this.actualStartTime) {
    const now = new Date();
    const scheduledEnd = new Date(`${this.scheduledDate.toDateString()} ${this.endTime}`);
    const total = scheduledEnd - this.actualStartTime;
    const elapsed = now - this.actualStartTime;
    return Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  }
  
  const progressMap = {
    pending: 10,
    confirmed: 30,
    in_progress: 60
  };
  
  return progressMap[this.status] || 0;
});

bookingSchema.virtual('timeRemaining').get(function() {
  if (this.status === 'in_progress' && this.actualStartTime) {
    const now = new Date();
    const scheduledEnd = new Date(`${this.scheduledDate.toDateString()} ${this.endTime}`);
    const remaining = Math.max(0, Math.round((scheduledEnd - now) / (1000 * 60)));
    return remaining;
  }
  return null;
});

bookingSchema.virtual('isDelayed').get(function() {
  if (this.qualityMetrics?.punctuality?.delayMinutes) {
    return this.qualityMetrics.punctuality.delayMinutes > 15; // 15+ minutes is considered delayed
  }
  return false;
});

bookingSchema.virtual('statusColor').get(function() {
  const colors = {
    pending: 'yellow',
    confirmed: 'blue',
    in_progress: 'green',
    completed: 'green',
    cancelled: 'red',
    declined: 'red',
    no_show: 'orange',
    expired: 'gray'
  };
  return colors[this.status] || 'gray';
});

// Pre-save middleware to generate booking number
bookingSchema.pre('save', async function(next) {
  if (!this.bookingNumber) {
    const count = await this.constructor.countDocuments();
    this.bookingNumber = `LUC${Date.now().toString().slice(-6)}${(count + 1).toString().padStart(4, '0')}`;
  }
  next();
});

// ENHANCED: Pre-save middleware with tracking features
bookingSchema.pre('save', function(next) {
  // Add status history
  if (this.isModified('status') && !this.isNew) {
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date(),
      updatedBy: this._updatedBy || null,
      notes: this._statusNotes || null,
      metadata: this._statusMetadata || {}
    });
  }

  // Update communication count
  if (this.isModified('messages')) {
    this.communicationCount = this.messages.length;
    this.lastCommunication = new Date();
  }

  // Calculate efficiency ratio
  if (this.metadata?.estimatedDuration && this.actualDuration) {
    this.metadata.efficiencyRatio = this.actualDuration / this.metadata.estimatedDuration;
  }

  // Update location history if coordinates changed
  if (this.isModified('currentCoordinates') && this.currentCoordinates?.coordinates?.length === 2) {
    if (!this.locationHistory) this.locationHistory = [];
    this.locationHistory.push({
      location: this.currentLocation,
      coordinates: this.currentCoordinates,
      timestamp: new Date(),
      accuracy: this._gpsAccuracy || null
    });
  }

  next();
});

// Pre-save middleware to calculate total amount
bookingSchema.pre('save', function(next) {
  if (this.isModified('pricing')) {
    const additionalServicesTotal = this.pricing.additionalServices.reduce((sum, service) => sum + service.price, 0);
    this.pricing.totalAmount = this.pricing.basePrice + this.pricing.travelFee + additionalServicesTotal - this.pricing.discount;
  }
  next();
});

// ENHANCED: Method to update status with comprehensive tracking
bookingSchema.methods.updateStatus = function(newStatus, reason, updatedBy, metadata = {}) {
  const oldStatus = this.status;
  this.status = newStatus;
  this._updatedBy = updatedBy;
  this._statusNotes = reason;
  this._statusMetadata = metadata;
  
  // Update timing based on status
  const now = new Date();
  switch(newStatus) {
    case 'confirmed':
      if (!this.confirmedAt) this.confirmedAt = now;
      break;
    case 'in_progress':
      if (!this.actualStartTime) this.actualStartTime = now;
      break;
    case 'completed':
      if (!this.actualEndTime) {
        this.actualEndTime = now;
        if (this.actualStartTime) {
          this.actualDuration = Math.round((this.actualEndTime - this.actualStartTime) / (1000 * 60));
        }
      }
      break;
  }
  
  return { oldStatus, newStatus };
};

// ENHANCED: Method to update location with tracking
bookingSchema.methods.updateLocation = function(location, coordinates, accuracy) {
  this.currentLocation = location;
  if (coordinates && coordinates.length === 2) {
    this.currentCoordinates = {
      type: 'Point',
      coordinates: coordinates // [lng, lat]
    };
  }
  this.lastLocationUpdate = new Date();
  this._gpsAccuracy = accuracy;
  return this.save();
};

// Method to add message
bookingSchema.methods.addMessage = function(senderId, message, attachments = []) {
  const now = new Date();
  
  this.messages.push({
    sender: senderId,
    message,
    attachments,
    timestamp: now
  });
  
  // Calculate response time
  const lastMessage = this.messages
    .filter(msg => msg.sender.toString() !== senderId.toString())
    .sort((a, b) => b.timestamp - a.timestamp)[0];
    
  if (lastMessage) {
    const responseTime = Math.round((now - lastMessage.timestamp) / (1000 * 60)); // in minutes
    this.responseTime = this.responseTime || {};
    this.responseTime.lastResponseTime = responseTime;
  }
  
  // Mark previous messages as read by sender
  this.messages.forEach(msg => {
    if (msg.sender.toString() === senderId.toString()) {
      msg.isRead = true;
    }
  });
};

// Method to mark messages as read
bookingSchema.methods.markMessagesAsRead = function(userId) {
  this.messages.forEach(msg => {
    if (msg.sender.toString() !== userId.toString()) {
      msg.isRead = true;
    }
  });
};

// Method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const bookingTime = new Date(`${this.scheduledDate.toDateString()} ${this.startTime}`);
  const hoursUntilBooking = (bookingTime - now) / (1000 * 60 * 60);
  
  return hoursUntilBooking > 24 && ['pending', 'confirmed'].includes(this.status);
};

// Method to calculate cancellation fee
bookingSchema.methods.calculateCancellationFee = function() {
  const now = new Date();
  const bookingTime = new Date(`${this.scheduledDate.toDateString()} ${this.startTime}`);
  const hoursUntilBooking = (bookingTime - now) / (1000 * 60 * 60);
  
  if (hoursUntilBooking > 24) return 0;
  if (hoursUntilBooking > 2) return this.pricing.totalAmount * 0.25;
  return this.pricing.totalAmount * 0.5;
};

// ENHANCED: Method to process payment with tracking
bookingSchema.methods.processPayment = function(paymentMethod, transactionId, paymentReference) {
  this.payment.method = paymentMethod;
  this.payment.status = 'processing';
  this.payment.transactionId = transactionId;
  this.payment.paymentReference = paymentReference;
  
  // Add to payment history
  this.payment.paymentHistory.push({
    action: 'processing',
    amount: this.pricing.totalAmount,
    timestamp: new Date(),
    reference: paymentReference
  });
};

// ENHANCED: Method to confirm payment with tracking
bookingSchema.methods.confirmPayment = function() {
  this.payment.status = 'completed';
  this.payment.paidAt = new Date();
  
  // Add to payment history
  this.payment.paymentHistory.push({
    action: 'completed',
    amount: this.pricing.totalAmount,
    timestamp: new Date(),
    reference: this.payment.paymentReference
  });
  
  // Auto-confirm booking if payment successful
  if (this.status === 'pending') {
    this.updateStatus('confirmed', 'Payment confirmed', null);
  }
};

// Method to process refund
bookingSchema.methods.processRefund = function(amount, reason) {
  this.payment.refundAmount = amount;
  this.payment.refundReason = reason;
  this.payment.refundedAt = new Date();
  this.payment.status = amount >= this.pricing.totalAmount ? 'refunded' : 'partially_refunded';
  
  // Add to payment history
  this.payment.paymentHistory.push({
    action: 'refunded',
    amount: amount,
    timestamp: new Date(),
    notes: reason
  });
};

// ENHANCED: Method to check in with verification
// AFTER (fixed method name):
bookingSchema.methods.performCheckIn = function(location, notes, photos, verificationMethod = 'gps', verificationData = {}) {
  this.checkIn = {
    timestamp: new Date(),
    location,
    notes,
    photos,
    verification: {
      method: verificationMethod,
      verified: true,
      verificationData
    }
  };
  this.updateStatus('in_progress', 'Service started', null);
  
  // Calculate punctuality
  const scheduledStart = new Date(`${this.scheduledDate.toDateString()} ${this.startTime}`);
  const actualStart = this.checkIn.timestamp;
  const delayMinutes = Math.max(0, Math.round((actualStart - scheduledStart) / (1000 * 60)));
  
  this.qualityMetrics = this.qualityMetrics || {};
  this.qualityMetrics.punctuality = {
    scheduledArrival: scheduledStart,
    actualArrival: actualStart,
    delayMinutes
  };
};

// ENHANCED: Method to check out with comprehensive reporting
// AFTER:
bookingSchema.methods.performCheckOut = function(location, notes, photos, serviceReport, customerSignature) {
  this.checkOut = {
    timestamp: new Date(),
    location,
    notes,
    photos,
    serviceReport,
    verification: {
      method: 'photo',
      verified: true,
      customerSignature
    }
  };
  this.updateStatus('completed', 'Service completed', null);
  
  // Calculate actual duration and efficiency
  if (this.actualStartTime) {
    this.actualDuration = Math.round((this.checkOut.timestamp - this.actualStartTime) / (1000 * 60));
    
    this.qualityMetrics = this.qualityMetrics || {};
    this.qualityMetrics.efficiency = {
      estimatedDuration: this.duration,
      actualDuration: this.actualDuration,
      efficiencyRating: this.actualDuration <= this.duration ? 5 : Math.max(1, 5 - Math.floor((this.actualDuration - this.duration) / 30))
    };
  }
};

// ENHANCED: Method to add customer review with categories
bookingSchema.methods.addCustomerReview = function(rating, comment, images = [], categories = {}) {
  if (this.status !== 'completed') {
    throw new Error('Can only review completed bookings');
  }
  
  this.customerReview = {
    rating,
    comment,
    reviewedAt: new Date(),
    images,
    categories,
    wouldRecommend: rating >= 4
  };
};

// Method to add provider review
bookingSchema.methods.addProviderReview = function(rating, comment, petBehaviorNotes, categories = {}) {
  if (this.status !== 'completed') {
    throw new Error('Can only review completed bookings');
  }
  
  this.providerReview = {
    rating,
    comment,
    reviewedAt: new Date(),
    petBehaviorNotes,
    categories
  };
};

// ENHANCED: Method to update service progress
bookingSchema.methods.updateServiceProgress = function(milestone, completed, notes, images, completedBy) {
  const existingIndex = this.serviceProgress.findIndex(p => p.milestone === milestone);
  
  if (existingIndex >= 0) {
    this.serviceProgress[existingIndex].completed = completed;
    this.serviceProgress[existingIndex].timestamp = new Date();
    this.serviceProgress[existingIndex].notes = notes;
    this.serviceProgress[existingIndex].images = images;
  } else {
    this.serviceProgress.push({
      milestone,
      completed,
      timestamp: new Date(),
      notes,
      images,
      completedBy
    });
  }
  
  return this.save();
};

// Static method to find bookings by date range
bookingSchema.statics.findByDateRange = function(startDate, endDate, filters = {}) {
  const query = {
    scheduledDate: {
      $gte: startDate,
      $lte: endDate
    },
    ...filters
  };
  
  return this.find(query)
    .populate('customer', 'name email phone avatar')
    .populate('provider', 'name email phone avatar')
    .populate('service', 'title category pricing')
    .populate('pets.pet', 'name type breed')
    .sort({ scheduledDate: 1 });
};

// Static method to find upcoming bookings
bookingSchema.statics.findUpcoming = function(userId, role = 'customer') {
  const query = {
    [role]: userId,
    scheduledDate: { $gte: new Date() },
    status: { $in: ['confirmed', 'in_progress'] }
  };
  
  return this.find(query)
    .populate('customer', 'name avatar')
    .populate('provider', 'name avatar')
    .populate('service', 'title category')
    .sort({ scheduledDate: 1 })
    .limit(10);
};

// ENHANCED: Static method to get active bookings with tracking info
bookingSchema.statics.getActiveBookings = function(userId, role = 'customer') {
  const query = {
    [role]: userId,
    status: { $in: ['confirmed', 'in_progress'] }
  };
  
  return this.find(query)
    .populate('customer', 'name avatar phone')
    .populate('provider', 'name avatar phone location rating')
    .populate('service', 'title category pricing')
    .populate('pets.pet', 'name type breed')
    .sort({ scheduledDate: 1 });
};

// ENHANCED: Static method to get comprehensive booking statistics
bookingSchema.statics.getBookingStats = async function(userId, role = 'customer', startDate, endDate) {
  const matchQuery = {
    [role]: mongoose.Types.ObjectId(userId)
  };
  
  if (startDate && endDate) {
    matchQuery.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  const stats = await this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalBookings: { $sum: 1 },
        completedBookings: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        cancelledBookings: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        inProgressBookings: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
        totalEarnings: { $sum: '$pricing.totalAmount' },
        averageRating: { $avg: '$customerReview.rating' },
        averageServiceDuration: { $avg: '$actualDuration' },
        onTimePercentage: {
          $avg: {
            $cond: [
              { $lte: ['$qualityMetrics.punctuality.delayMinutes', 15] },
              1, 0
            ]
          }
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalBookings: 0,
    completedBookings: 0,
    cancelledBookings: 0,
    inProgressBookings: 0,
    totalEarnings: 0,
    averageRating: 0,
    averageServiceDuration: 0,
    onTimePercentage: 0
  };
};

// ENHANCED: Static method to get tracking analytics
bookingSchema.statics.getTrackingAnalytics = async function(userId, role = 'provider') {
  const matchQuery = { [role]: mongoose.Types.ObjectId(userId) };
  
  const analytics = await this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalDistance: { $sum: '$metadata.totalDistance' },
        averageResponseTime: { $avg: '$responseTime.averageProviderResponse' },
        punctualityScore: {
          $avg: {
            $cond: [
              { $lte: ['$qualityMetrics.punctuality.delayMinutes', 5] },
              100,
              {
                $max: [0, {
                  $subtract: [100, { $multiply: ['$qualityMetrics.punctuality.delayMinutes', 2] }]
                }]
              }
            ]
          }
        },
        qualityScore: { $avg: '$qualityMetrics.efficiency.efficiencyRating' },
        communicationScore: { $avg: '$qualityMetrics.communication.professionalism' }
      }
    }
  ]);
  
  return analytics[0] || {
    totalDistance: 0,
    averageResponseTime: 0,
    punctualityScore: 0,
    qualityScore: 0,
    communicationScore: 0
  };
};

// ENHANCED: Static method to find nearby active bookings
bookingSchema.statics.findNearbyActiveBookings = function(coordinates, maxDistanceKm = 10) {
  return this.find({
    status: { $in: ['confirmed', 'in_progress'] },
    'currentCoordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: coordinates // [lng, lat]
        },
        $maxDistance: maxDistanceKm * 1000 // Convert km to meters
      }
    }
  })
    .populate('customer', 'name phone')
    .populate('provider', 'name phone')
    .populate('service', 'title category')
    .limit(20);
};

// ENHANCED: Static method to get performance insights
bookingSchema.statics.getPerformanceInsights = async function(userId, role = 'provider') {
  const recentBookings = await this.find({
    [role]: userId,
    status: 'completed',
    completedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
  }).sort({ completedAt: -1 }).limit(50);
  
  if (recentBookings.length === 0) {
    return {
      trends: {},
      recommendations: [],
      riskFactors: []
    };
  }
  
  const insights = {
    trends: {
      punctualityTrend: this._calculateTrend(recentBookings, 'qualityMetrics.punctuality.delayMinutes', true),
      ratingTrend: this._calculateTrend(recentBookings, 'customerReview.rating'),
      efficiencyTrend: this._calculateTrend(recentBookings, 'qualityMetrics.efficiency.efficiencyRating'),
      communicationTrend: this._calculateTrend(recentBookings, 'responseTime.averageProviderResponse', true)
    },
    recommendations: [],
    riskFactors: []
  };
  
  // Generate recommendations based on performance
  const avgDelay = recentBookings.reduce((sum, b) => sum + (b.qualityMetrics?.punctuality?.delayMinutes || 0), 0) / recentBookings.length;
  if (avgDelay > 15) {
    insights.recommendations.push('Consider adjusting travel time estimates to improve punctuality');
  }
  
  const avgRating = recentBookings.reduce((sum, b) => sum + (b.customerReview?.rating || 0), 0) / recentBookings.length;
  if (avgRating < 4.0) {
    insights.recommendations.push('Focus on service quality improvements to boost customer satisfaction');
  }
  
  // Identify risk factors
  const cancellationRate = recentBookings.filter(b => b.status === 'cancelled').length / recentBookings.length;
  if (cancellationRate > 0.1) {
    insights.riskFactors.push('High cancellation rate detected');
  }
  
  return insights;
};

// Helper method for trend calculation
bookingSchema.statics._calculateTrend = function(bookings, field, isLowerBetter = false) {
  if (bookings.length < 2) return 'insufficient_data';
  
  const values = bookings.map(b => {
    const fieldValue = field.split('.').reduce((obj, key) => obj?.[key], b);
    return fieldValue || 0;
  }).filter(v => v > 0);
  
  if (values.length < 2) return 'no_data';
  
  const firstHalf = values.slice(0, Math.floor(values.length / 2));
  const secondHalf = values.slice(Math.floor(values.length / 2));
  
  const firstAvg = firstHalf.reduce((sum, v) => sum + v, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, v) => sum + v, 0) / secondHalf.length;
  
  const improvement = isLowerBetter ? firstAvg - secondAvg : secondAvg - firstAvg;
  const changePercent = Math.abs(improvement / firstAvg) * 100;
  
  if (changePercent < 5) return 'stable';
  return improvement > 0 ? 'improving' : 'declining';
};

// ENHANCED: Method to generate tracking URL for customers
bookingSchema.methods.generateTrackingUrl = function(baseUrl = 'https://app.lucacify.com') {
  return `${baseUrl}/track/${this.bookingNumber}`;
};

// ENHANCED: Method to get real-time tracking data
bookingSchema.methods.getTrackingData = function() {
  return {
    bookingNumber: this.bookingNumber,
    status: this.status,
    progressPercentage: this.progressPercentage,
    timeRemaining: this.timeRemaining,
    currentLocation: this.currentLocation,
    currentCoordinates: this.currentCoordinates,
    lastLocationUpdate: this.lastLocationUpdate,
    provider: {
      name: this.provider?.name,
      phone: this.provider?.phone,
      avatar: this.provider?.avatar
    },
    estimatedArrival: this.qualityMetrics?.punctuality?.scheduledArrival,
    actualArrival: this.qualityMetrics?.punctuality?.actualArrival,
    serviceProgress: this.serviceProgress?.filter(p => p.completed),
    isDelayed: this.isDelayed,
    delayMinutes: this.qualityMetrics?.punctuality?.delayMinutes || 0
  };
};

// ENHANCED: Method to send tracking update notification
bookingSchema.methods.sendTrackingUpdate = async function(updateType, data = {}) {
  // This would integrate with your notification service
  const notification = {
    bookingId: this._id,
    bookingNumber: this.bookingNumber,
    customerId: this.customer,
    providerId: this.provider,
    type: updateType,
    data: {
      status: this.status,
      location: this.currentLocation,
      ...data
    },
    timestamp: new Date()
  };
  
  // Example integration points:
  // await NotificationService.send(notification);
  // await WebSocketService.emit(`booking_${this._id}`, notification);
  // await SMSService.sendUpdate(this.customer, notification);
  
  console.log('Tracking update sent:', notification);
  return notification;
};

// ENHANCED: Method to calculate service quality score
bookingSchema.methods.calculateQualityScore = function() {
  if (this.status !== 'completed') return null;
  
  let score = 0;
  let factors = 0;
  
  // Punctuality (30% weight)
  if (this.qualityMetrics?.punctuality?.delayMinutes !== undefined) {
    const punctualityScore = Math.max(0, 100 - (this.qualityMetrics.punctuality.delayMinutes * 2));
    score += punctualityScore * 0.3;
    factors += 0.3;
  }
  
  // Customer rating (40% weight)
  if (this.customerReview?.rating) {
    score += (this.customerReview.rating / 5) * 100 * 0.4;
    factors += 0.4;
  }
  
  // Efficiency (20% weight)
  if (this.qualityMetrics?.efficiency?.efficiencyRating) {
    score += (this.qualityMetrics.efficiency.efficiencyRating / 5) * 100 * 0.2;
    factors += 0.2;
  }
  
  // Communication (10% weight)
  if (this.qualityMetrics?.communication?.professionalism) {
    score += (this.qualityMetrics.communication.professionalism / 5) * 100 * 0.1;
    factors += 0.1;
  }
  
  return factors > 0 ? Math.round(score / factors) : null;
};

// ENHANCED: Method to predict completion time
bookingSchema.methods.predictCompletionTime = function() {
  if (this.status !== 'in_progress' || !this.actualStartTime) return null;
  
  const now = new Date();
  const elapsed = (now - this.actualStartTime) / (1000 * 60); // minutes
  
  // Use actual duration vs estimated to predict
  const progressPercentage = this.progressPercentage || 0;
  if (progressPercentage <= 0) return null;
  
  const estimatedTotal = (elapsed / progressPercentage) * 100;
  const remainingMinutes = Math.max(0, estimatedTotal - elapsed);
  
  const predictedCompletion = new Date(now.getTime() + (remainingMinutes * 60 * 1000));
  return predictedCompletion;
};

module.exports = mongoose.model('Booking', bookingSchema);