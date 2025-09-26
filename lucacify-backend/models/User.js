// models/User.js - FIXED VERSION - Remove required subdocuments
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

// Subdocument Schemas for Different Roles

// Customer Profile Schema (role: 'user')
const customerProfileSchema = new mongoose.Schema({
  preferences: {
    petTypes: [String],
    serviceTypes: [String],
    priceRange: {
      min: Number,
      max: Number
    }
  },
  emergencyContact: {
    name: String,
    phone: String,
    relationship: String
  },
  totalBookings: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  favoriteProviders: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { _id: false });

// Service Provider Profile Schema (role: 'service_provider')
const serviceProviderProfileSchema = new mongoose.Schema({
  // Basic Provider Info
  displayName: {
    type: String,
    trim: true
  },
  profileImage: String,
  about: {
    type: String,
    maxlength: [2000, 'About section cannot exceed 2000 characters']
  },
// Add to models/User.js serviceProviderProfileSchema:
  welcomeEmailSent: { type: Boolean, default: false },
  welcomeEmailSentAt: Date,
  // Verification Status
  isVerified: { type: Boolean, default: false },
  verificationCode: String,
  verificationDocuments: [String],
  
  // Services & Specialization
  primaryService: String,
  services: [String],
  animals: [String], // Pet types handled
  
  // Location & Service Area
  location: {
    address: String,
    city: String,
    state: String,
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        default: [0, 0] // [longitude, latitude]
      }
    }
  },
  serviceRadius: { type: Number, default: 10 }, // km
  
  // Professional Details
  experience: {
    years: Number,
    description: String
  },
  certifications: [String],
  
  // Business Information
  businessInfo: {
    isRegistered: { type: Boolean, default: false },
    registrationNumber: String,
    taxId: String,
    insurance: {
      hasInsurance: { type: Boolean, default: false },
      provider: String,
      policyNumber: String,
      expiryDate: Date
    }
  },
  
  // Pricing
  pricing: {
    hourlyRate: Number,
    dayRate: Number,
    weeklyRate: Number,
    customRates: [{
      service: String,
      rate: Number,
      unit: String // 'per_hour', 'per_day', 'per_walk', etc.
    }]
  },
  
  // Availability
  availability: {
    monday: {
      available: { type: Boolean, default: true },
      slots: [{ start: String, end: String }]
    },
    tuesday: {
      available: { type: Boolean, default: true },
      slots: [{ start: String, end: String }]
    },
    wednesday: {
      available: { type: Boolean, default: true },
      slots: [{ start: String, end: String }]
    },
    thursday: {
      available: { type: Boolean, default: true },
      slots: [{ start: String, end: String }]
    },
    friday: {
      available: { type: Boolean, default: true },
      slots: [{ start: String, end: String }]
    },
    saturday: {
      available: { type: Boolean, default: false },
      slots: [{ start: String, end: String }]
    },
    sunday: {
      available: { type: Boolean, default: false },
      slots: [{ start: String, end: String }]
    }
  },
  
  // Statistics & Performance
  stats: {
    completedJobs: { type: Number, default: 0 },
    totalBookings: { type: Number, default: 0 },
    cancelledBookings: { type: Number, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    views: { type: Number, default: 0 }
  },
  
  performance: {
    responseTime: { type: Number, default: 0 }, // in minutes
    acceptanceRate: { type: Number, default: 0 }, // percentage
    completionRate: { type: Number, default: 0 }, // percentage
    lastActive: { type: Date, default: Date.now }
  },
  
  // Gallery & Reviews
  galleryImages: [{
    url: String,
    caption: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  
  reviews: [{
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    createdAt: { type: Date, default: Date.now }
  }],
  
    // Status & Communication (Enhanced)
    status: {
      type: String,
      enum: ['under_review', 'pending_verification', 'verification_in_progress', 'approved', 'active', 'suspended', 'rejected'],
      default: 'under_review'
    },
    // Admin Feedback (FIXED - Enhanced Structure)
    adminFeedback: {
      message: {
        type: String,
        default: "",
        maxlength: [1000, 'Admin feedback cannot exceed 1000 characters']
      },
      addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      addedAt: {
        type: Date,
        default: Date.now
      }
    },
    // Status History for Tracking Changes
  statusHistory: [{
    status: {
      type: String,
      enum: ['under_review', 'pending_verification', 'verification_in_progress', 'approved', 'active', 'suspended', 'rejected'],
      required: true
    },
    reason: String,
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Verification Documents (Enhanced)
  verificationDocuments: [{
    type: {
      type: String,
      enum: ['government_id', 'proof_of_address', 'certification', 'insurance', 'other'],
      required: true
    },
    urls: [String],
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  }],

  contactPreferences: {
    phone: { type: Boolean, default: true },
    email: { type: Boolean, default: true },
    inApp: { type: Boolean, default: true }
  }
}, { _id: false });

// Veterinary Doctor Profile Schema (role: 'veterinary_doctor')
const veterinaryProfileSchema = new mongoose.Schema({
  // Basic Vet Info
  displayName: {
    type: String,
    trim: true
  },
  profileImage: String,
  
  // Professional Details
  licenseNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  specializations: [String],
  yearsOfExperience: Number,
  
  // Clinic Information
  clinicInfo: {
    name: String,
    address: String,
    city: String,
    state: String,
    phone: String,
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number],
        default: [0, 0]
      }
    }
  },
  
  // Services & Pricing
  services: [String],
  consultationFee: Number,
  homeVisitFee: Number,
  emergencyFee: Number,
  
  // Availability
  availability: {
    monday: { available: Boolean, hours: { start: String, end: String } },
    tuesday: { available: Boolean, hours: { start: String, end: String } },
    wednesday: { available: Boolean, hours: { start: String, end: String } },
    thursday: { available: Boolean, hours: { start: String, end: String } },
    friday: { available: Boolean, hours: { start: String, end: String } },
    saturday: { available: Boolean, hours: { start: String, end: String } },
    sunday: { available: Boolean, hours: { start: String, end: String } }
  },
  
  // Verification & Stats
  isVerified: { type: Boolean, default: false },
  verificationDocuments: [String],
  
  stats: {
    totalConsultations: { type: Number, default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    reviewsCount: { type: Number, default: 0 }
  },
  
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'under_review'],
    default: 'under_review'
  }
}, { _id: false });

// Main User Schema
const userSchema = new mongoose.Schema({
  // Basic Information - GLOBALLY UNIQUE
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters'],
    match: [/^[a-zA-Z\s'-]+$/, 'Name can only contain letters, spaces, hyphens, and apostrophes']
  },
  
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true, // GLOBALLY UNIQUE across all roles
    lowercase: true,
    trim: true,
    maxlength: [254, 'Email is too long'],
    match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Invalid email format'],
    validate: {
      validator: function(email) {
        const disposableDomains = ['tempmail.com', 'mailinator.com', '10minutemail.com'];
        const domain = email.split('@')[1]?.toLowerCase();
        return !disposableDomains.some(disposable => domain.includes(disposable));
      },
      message: 'Disposable email addresses are not allowed'
    }
  },
  
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    unique: true, // GLOBALLY UNIQUE across all roles
    trim: true,
    match: [/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format']
  },
  
  password: {
    type: String,
    required: function() { return !this.firebaseUid; },
    minlength: [8, 'Password must be at least 8 characters'],
    maxlength: [128, 'Password is too long'],
    validate: {
      validator: function(password) {
        if (!password && this.firebaseUid) return true;
        return /[a-z]/.test(password) && /[A-Z]/.test(password) && 
               /[0-9]/.test(password) && /[!@#$%^&*]/.test(password) && 
               !/[ \t\n]/.test(password) && !/(.)\1{3,}/.test(password);
      },
      message: 'Password must contain uppercase, lowercase, number, special character, no spaces, and no 4+ repeated characters'
    }
  },

  // Role - PERMANENT (no switching allowed)
  role: {
    type: String,
    enum: ['user', 'service_provider', 'veterinary_doctor', 'admin'],
    required: true,
    immutable: true // Prevents role changes after creation
  },
  
  // Account Status & Verification
  accountStatus: {
    type: String,
    enum: ['pending', 'active', 'suspended', 'banned'],
    default: 'pending'
  },
  
  isEmailVerified: { type: Boolean, default: false },
  isPhoneVerified: { type: Boolean, default: false },
  isProfileComplete: { type: Boolean, default: false },

  // Authentication & Security
  firebaseUid: { type: String, unique: true, sparse: true },
  lastLogin: Date,
  loginAttempts: { type: Number, default: 0 },
  lockUntil: Date,

  // OTP and Reset Tokens
  emailOTP: {
    code: String,
    expiresAt: Date,
    attempts: { type: Number, default: 0 }
  },
  phoneOTP: {
    code: String,
    expiresAt: Date,
    attempts: { type: Number, default: 0 }
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date,

  // Profile Information
  avatar: String,
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer_not_to_say']
  },

  // Contact & Preferences
  language: { type: String, default: 'en' },
  timezone: { type: String, default: 'Africa/Lagos' },
  currency: { type: String, default: 'NGN' },

  // Address Information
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
      coordinates: {
        type: [Number],
        default: [0, 0]
      }
    }
  },

  // Notification Preferences
  notificationPreferences: {
    email: {
      marketing: { type: Boolean, default: true },
      booking: { type: Boolean, default: true },
      reminders: { type: Boolean, default: true },
      system: { type: Boolean, default: true }
    },
    sms: {
      booking: { type: Boolean, default: true },
      reminders: { type: Boolean, default: true },
      emergency: { type: Boolean, default: true }
    },
    push: {
      booking: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      reminders: { type: Boolean, default: true }
    }
  },

  // Device Tokens for Push Notifications
  deviceTokens: [{
    token: String,
    platform: { type: String, enum: ['ios', 'android', 'web'] },
    lastUsed: { type: Date, default: Date.now }
  }],
  // Email Job Scheduling (for welcome emails)
  emailJobs: [{
    type: {
      type: String,
      enum: ['welcome_email'],
      required: true
    },
    scheduledFor: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending'
    },
    createdAt: {
      type: Date,
      default: Date.now
    },
    processedAt: {
      type: Date
    }
  }],
  // Subscription and Payment
  subscription: {
    type: { type: String, enum: ['free', 'basic', 'premium'], default: 'free' },
    status: { type: String, enum: ['active', 'cancelled', 'expired'], default: 'active' },
    startDate: Date,
    endDate: Date,
    paymentMethod: String
  },

  // Activity Tracking
  lastActiveAt: { type: Date, default: Date.now },

  // ROLE-BASED SUBDOCUMENTS - FIXED: Made optional
  customerProfile: customerProfileSchema,
  serviceProviderProfile: serviceProviderProfileSchema,
  veterinaryProfile: veterinaryProfileSchema

}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Remove sensitive fields
      delete ret.password;
      delete ret.emailOTP;
      delete ret.phoneOTP;
      delete ret.resetPasswordToken;
      delete ret.resetPasswordExpires;
      delete ret.loginAttempts;
      delete ret.lockUntil;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// INDEXES - Critical for Performance and Uniqueness
userSchema.index({ email: 1 }); // Unique across all roles
userSchema.index({ phone: 1 }); // Unique across all roles
userSchema.index({ firebaseUid: 1 });
userSchema.index({ role: 1, accountStatus: 1 });

// Service Provider Specific Indexes
userSchema.index({ 'serviceProviderProfile.location.coordinates': '2dsphere' });
userSchema.index({ 'serviceProviderProfile.primaryService': 1, 'serviceProviderProfile.status': 1 });
userSchema.index({ 'serviceProviderProfile.stats.rating': -1 });

// Veterinary Specific Indexes
userSchema.index({ 'veterinaryProfile.licenseNumber': 1 });
userSchema.index({ 'veterinaryProfile.clinicInfo.coordinates': '2dsphere' });

// Compound Indexes
userSchema.index({ role: 1, isProfileComplete: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ lastActiveAt: -1 });

// VIRTUALS
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

userSchema.virtual('displayName').get(function() {
  if (this.role === 'service_provider' && this.serviceProviderProfile?.displayName) {
    return this.serviceProviderProfile.displayName;
  }
  if (this.role === 'veterinary_doctor' && this.veterinaryProfile?.displayName) {
    return this.veterinaryProfile.displayName;
  }
  return this.name || this.email.split('@')[0];
});

userSchema.virtual('age').get(function() {
  if (!this.dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// PRE-SAVE MIDDLEWARE
userSchema.pre('save', async function(next) {
  // Hash password if modified
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
  }
  
  // Initialize role-specific profile if needed
  if (this.isNew) {
    switch (this.role) {
      case 'user':
        if (!this.customerProfile) {
          this.customerProfile = {};
        }
        break;
      case 'service_provider':
        if (!this.serviceProviderProfile) {
          this.serviceProviderProfile = {
            displayName: this.name,
            about: `Hi! I'm ${this.name} and I love taking care of pets.`,
            primaryService: 'Pet care',
            services: ['Pet care'],
            animals: ['Dogs', 'Cats'],
            location: {
              city: 'Unknown',
              state: 'Unknown',
              address: '',
              coordinates: { type: 'Point', coordinates: [0, 0] }
            },
            status: 'under_review',
            isVerified: false,
            stats: {
              completedJobs: 0,
              totalBookings: 0,
              cancelledBookings: 0,
              rating: 0,
              reviewsCount: 0,
              likes: 0,
              views: 0
            },
            performance: {
              responseTime: 0,
              acceptanceRate: 0,
              completionRate: 0,
              lastActive: new Date()
            },
            contactPreferences: {
              phone: true,
              email: true,
              inApp: true
            }
          };
        }
        break;
      case 'veterinary_doctor':
        if (!this.veterinaryProfile) {
          this.veterinaryProfile = {
            displayName: this.name,
            licenseNumber: '',
            services: ['General consultation'],
            clinicInfo: {
              coordinates: { type: 'Point', coordinates: [0, 0] }
            },
            isVerified: false,
            stats: {
              totalConsultations: 0,
              rating: 0,
              reviewsCount: 0
            },
            status: 'under_review'
          };
        }
        break;
    }
  }
  
  // Fix coordinates for all role profiles
  if (this.serviceProviderProfile?.location?.coordinates) {
    const coords = this.serviceProviderProfile.location.coordinates.coordinates;
    if (!Array.isArray(coords) || coords.length !== 2 || 
        typeof coords[0] !== 'number' || typeof coords[1] !== 'number' ||
        isNaN(coords[0]) || isNaN(coords[1])) {
      this.serviceProviderProfile.location.coordinates.coordinates = [0, 0];
    }
  }
  
  if (this.veterinaryProfile?.clinicInfo?.coordinates) {
    const coords = this.veterinaryProfile.clinicInfo.coordinates.coordinates;
    if (!Array.isArray(coords) || coords.length !== 2 || 
        typeof coords[0] !== 'number' || typeof coords[1] !== 'number' ||
        isNaN(coords[0]) || isNaN(coords[1])) {
      this.veterinaryProfile.clinicInfo.coordinates.coordinates = [0, 0];
    }
  }
  
  next();
});

// METHODS
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateEmailOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailOTP = {
    code: otp,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    attempts: 0
  };
  return otp;
};

userSchema.methods.generatePhoneOTP = function() {
  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  this.phoneOTP = {
    code: otp,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    attempts: 0
  };
  return otp;
};

userSchema.methods.verifyEmailOTP = function(otp) {
  if (!this.emailOTP?.code || this.emailOTP.expiresAt < new Date() || this.emailOTP.attempts >= 5) {
    return false;
  }
  this.emailOTP.attempts++;
  if (this.emailOTP.code === otp) {
    this.isEmailVerified = true;
    this.emailOTP = undefined;
    return true;
  }
  return false;
};

userSchema.methods.verifyPhoneOTP = function(otp) {
  if (!this.phoneOTP?.code || this.phoneOTP.expiresAt < new Date() || this.phoneOTP.attempts >= 3) {
    return false;
  }
  this.phoneOTP.attempts++;
  if (this.phoneOTP.code === otp) {
    this.isPhoneVerified = true;
    this.phoneOTP = undefined;
    return true;
  }
  return false;
};

userSchema.methods.generatePasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  this.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  return resetToken;
};

userSchema.methods.addDeviceToken = function(token, platform) {
  this.deviceTokens = this.deviceTokens.filter(dt => dt.token !== token);
  this.deviceTokens.push({ token, platform, lastUsed: new Date() });
  if (this.deviceTokens.length > 5) {
    this.deviceTokens = this.deviceTokens.slice(-5);
  }
};

// FIXED: Add missing methods that authController.js calls
userSchema.methods.incLoginAttempts = function() {
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 };
  }
  return this.updateOne(updates);
};

userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({ $unset: { loginAttempts: 1, lockUntil: 1 } });
};

// STATIC METHODS for Service Providers
userSchema.statics.findServiceProviders = function(filters = {}) {
  const query = { 
    role: 'service_provider', 
    'serviceProviderProfile.status': 'active',
    'serviceProviderProfile.isVerified': true  // Only show verified providers
  };
  
  if (filters.service) {
    query.$or = [
      { 'serviceProviderProfile.primaryService': { $regex: filters.service, $options: 'i' } },
      { 'serviceProviderProfile.services': { $elemMatch: { $regex: filters.service, $options: 'i' } } }
    ];
  }
  
  if (filters.location) {
    query['serviceProviderProfile.location.city'] = { $regex: filters.location, $options: 'i' };
  }
  
  if (filters.minRating) {
    query['serviceProviderProfile.stats.rating'] = { $gte: filters.minRating };
  }
  
  return this.find(query).sort({ 'serviceProviderProfile.stats.rating': -1 });
};

userSchema.statics.findVeterinarians = function(filters = {}) {
  const query = { role: 'veterinary_doctor', 'veterinaryProfile.status': 'active' };
  
  if (filters.specialization) {
    query['veterinaryProfile.specializations'] = { $in: [filters.specialization] };
  }
  
  if (filters.location) {
    query['veterinaryProfile.clinicInfo.city'] = { $regex: filters.location, $options: 'i' };
  }
  
  return this.find(query).sort({ 'veterinaryProfile.stats.rating': -1 });
};

module.exports = mongoose.model('User', userSchema);