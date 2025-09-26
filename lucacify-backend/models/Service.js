// models/Service.js - Service Listings and Management
const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  // Service Provider Information
  provider: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Service must have a provider'],
    index: true
  },

  // Basic Service Information
  title: {
    type: String,
    required: [true, 'Service title is required'],
    trim: true,
    minlength: [5, 'Service title must be at least 5 characters'],
    maxlength: [100, 'Service title cannot exceed 100 characters']
  },

  description: {
    type: String,
    required: [true, 'Service description is required'],
    trim: true,
    minlength: [20, 'Service description must be at least 20 characters'],
    maxlength: [2000, 'Service description cannot exceed 2000 characters']
  },

  category: {
    type: String,
    required: [true, 'Service category is required'],
    enum: [
      'pet_grooming',
      'pet_sitting',
      'dog_walking',
      'pet_boarding',
      'pet_training',
      'veterinary',
      'pet_transportation',
      'pet_photography',
      'pet_supplies',
      'other'
    ]
  },

  subcategory: {
    type: String,
    trim: true
  },

  // Pricing Information
  pricing: {
    type: {
      type: String,
      enum: ['fixed', 'hourly', 'per_pet', 'per_service', 'negotiable'],
      required: true
    },
    amount: {
      type: Number,
      min: [0, 'Price cannot be negative'],
      required: function() { return this.pricing.type !== 'negotiable'; }
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'NGN', 'GBP', 'EUR']
    },
    discount: {
      type: Number,
      min: 0,
      max: 100, // percentage
      default: 0
    },
    packages: [{
      name: String,
      description: String,
      price: Number,
      duration: String, // "1 hour", "1 day", etc.
      includes: [String]
    }]
  },

  // Service Details
  duration: {
    min: Number, // in minutes
    max: Number, // in minutes
    default: Number
  },

  petTypes: [{
    type: String,
    enum: ['dog', 'cat', 'bird', 'fish', 'rabbit', 'hamster', 'guinea_pig', 'reptile', 'other']
  }],

  petSizes: [{
    type: String,
    enum: ['extra_small', 'small', 'medium', 'large', 'extra_large']
  }],

  // Availability
  availability: {
    monday: {
      available: { type: Boolean, default: true },
      slots: [{ start: String, end: String }] // ["09:00", "17:00"]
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

  // Location and Service Area
  location: {
    address: String,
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
        type: [Number], // [longitude, latitude]
        default: [0, 0]
      }
    }
  },

  serviceArea: {
    radius: { type: Number, default: 10 }, // in km
    travelFee: { type: Number, default: 0 }, // additional cost for travel
    allowRemoteService: { type: Boolean, default: false }
  },

  // Service Features
  features: [{
    name: String,
    description: String,
    additionalCost: { type: Number, default: 0 }
  }],

  requirements: {
    petVaccination: { type: Boolean, default: false },
    ownerPresence: { type: Boolean, default: false },
    indoorOnly: { type: Boolean, default: false },
    specialNeeds: { type: Boolean, default: false },
    other: [String]
  },

  // Media
  images: [{
    url: { type: String, required: true },
    caption: String,
    isMain: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now }
  }],

  videos: [{
    url: { type: String, required: true },
    caption: String,
    duration: Number, // in seconds
    uploadedAt: { type: Date, default: Date.now }
  }],

  // Reviews and Ratings
  reviews: [{
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    comment: {
      type: String,
      maxlength: 1000
    },
    images: [String], // URLs to review images
    createdAt: { type: Date, default: Date.now },
    isVerified: { type: Boolean, default: false }, // Verified purchase
    response: {
      comment: String,
      respondedAt: Date
    }
  }],

  // Statistics
  stats: {
    totalBookings: { type: Number, default: 0 },
    completedBookings: { type: Number, default: 0 },
    cancelledBookings: { type: Number, default: 0 },
    averageRating: { type: Number, min: 0, max: 5, default: 0 },
    totalReviews: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    favoriteCount: { type: Number, default: 0 }
  },

  // Service Status
  status: {
    type: String,
    enum: ['draft', 'active', 'paused', 'suspended', 'deleted'],
    default: 'draft'
  },

  // Business Information
  businessInfo: {
    licenseNumber: String,
    insuranceNumber: String,
    certifications: [String], // URLs to certification documents
    experience: String, // "5 years", "Certified trainer", etc.
    languages: [String]
  },

  // Booking Configuration
  bookingConfig: {
    instantBooking: { type: Boolean, default: false },
    requireApproval: { type: Boolean, default: true },
    advanceBookingDays: { type: Number, default: 30 }, // How far in advance bookings allowed
    cancellationPolicy: {
      type: String,
      enum: ['flexible', 'moderate', 'strict'],
      default: 'moderate'
    },
    refundPolicy: String,
    specialInstructions: String
  },

  // SEO and Marketing
  seo: {
    slug: {
      type: String,
      unique: true,
      sparse: true
    },
    tags: [String],
    metaDescription: String
  },

  // Promotion
  promotion: {
    isFeatured: { type: Boolean, default: false },
    featuredUntil: Date,
    discount: {
      percentage: { type: Number, min: 0, max: 100 },
      validFrom: Date,
      validUntil: Date,
      maxUses: Number,
      currentUses: { type: Number, default: 0 }
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
serviceSchema.index({ provider: 1 });
serviceSchema.index({ category: 1 });
serviceSchema.index({ status: 1 });
serviceSchema.index({ 'location.coordinates': '2dsphere' });
serviceSchema.index({ 'stats.averageRating': -1 });
serviceSchema.index({ createdAt: -1 });
serviceSchema.index({ 'pricing.amount': 1 });

// Compound indexes
serviceSchema.index({ category: 1, status: 1 });
serviceSchema.index({ status: 1, 'stats.averageRating': -1 });
serviceSchema.index({ petTypes: 1, category: 1 });

// Virtual for main image
serviceSchema.virtual('mainImage').get(function() {
  const mainImg = this.images.find(img => img.isMain);
  return mainImg ? mainImg.url : (this.images[0] ? this.images[0].url : null);
});

// Virtual for display price
serviceSchema.virtual('displayPrice').get(function() {
  if (this.pricing.type === 'negotiable') return 'Negotiable';
  
  const amount = this.pricing.discount > 0 
    ? this.pricing.amount * (1 - this.pricing.discount / 100)
    : this.pricing.amount;
  
  const currency = this.pricing.currency;
  const symbol = currency === 'USD' ? '$' : currency === 'NGN' ? '₦' : currency;
  
  return `${symbol}${amount.toFixed(2)}`;
});

// Virtual for availability status
serviceSchema.virtual('isAvailable').get(function() {
  if (this.status !== 'active') return false;
  
  const today = new Date().toLocaleLowerCase();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const currentDay = dayNames[new Date().getDay()];
  
  return this.availability[currentDay]?.available || false;
});

// Pre-save middleware to generate slug
serviceSchema.pre('save', function(next) {
  if (this.isModified('title') && !this.seo.slug) {
    this.seo.slug = this.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  next();
});

// Pre-save middleware to update ratings
serviceSchema.pre('save', function(next) {
  if (this.reviews.length > 0) {
    const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
    this.stats.averageRating = Number((totalRating / this.reviews.length).toFixed(1));
    this.stats.totalReviews = this.reviews.length;
  }
  next();
});

// Method to add review
serviceSchema.methods.addReview = function(customerId, rating, comment, bookingId, images = []) {
  // Check if customer already reviewed this service
  const existingReview = this.reviews.find(r => r.customer.toString() === customerId.toString());
  if (existingReview) {
    throw new Error('Customer has already reviewed this service');
  }

  this.reviews.push({
    customer: customerId,
    booking: bookingId,
    rating,
    comment,
    images,
    isVerified: !!bookingId
  });

  // Update stats
  const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
  this.stats.averageRating = Number((totalRating / this.reviews.length).toFixed(1));
  this.stats.totalReviews = this.reviews.length;
};

// Method to respond to review
serviceSchema.methods.respondToReview = function(reviewId, response) {
  const review = this.reviews.id(reviewId);
  if (!review) throw new Error('Review not found');
  
  review.response = {
    comment: response,
    respondedAt: new Date()
  };
};

// Method to check availability for specific date/time
serviceSchema.methods.checkAvailability = function(date, duration) {
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = dayNames[date.getDay()];
  const dayAvailability = this.availability[dayName];
  
  if (!dayAvailability.available) return false;
  
  // Check if requested time falls within available slots
  const requestedTime = date.getHours() * 60 + date.getMinutes(); // in minutes
  const endTime = requestedTime + duration;
  
  return dayAvailability.slots.some(slot => {
    const [startHour, startMin] = slot.start.split(':').map(Number);
    const [endHour, endMin] = slot.end.split(':').map(Number);
    const slotStart = startHour * 60 + startMin;
    const slotEnd = endHour * 60 + endMin;
    
    return requestedTime >= slotStart && endTime <= slotEnd;
  });
};

// Method to update stats
serviceSchema.methods.updateStats = function(type, value = 1) {
  switch (type) {
    case 'view':
      this.stats.viewCount += value;
      break;
    case 'booking':
      this.stats.totalBookings += value;
      break;
    case 'completed':
      this.stats.completedBookings += value;
      break;
    case 'cancelled':
      this.stats.cancelledBookings += value;
      break;
    case 'favorite':
      this.stats.favoriteCount += value;
      break;
    case 'earnings':
      this.stats.totalEarnings += value;
      break;
  }
};

// Static method to find services by location
serviceSchema.statics.findByLocation = function(longitude, latitude, maxDistance = 10000) {
  return this.find({
    status: 'active',
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance
      }
    }
  });
};

// Static method to search services
serviceSchema.statics.searchServices = function(query, filters = {}) {
  const searchQuery = { status: 'active' };
  
  // Text search
  if (query) {
    searchQuery.$or = [
      { title: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { 'seo.tags': { $regex: query, $options: 'i' } }
    ];
  }
  
  // Category filter
  if (filters.category) {
    searchQuery.category = filters.category;
  }
  
  // Pet type filter
  if (filters.petType) {
    searchQuery.petTypes = filters.petType;
  }
  
  // Price range filter
  if (filters.minPrice || filters.maxPrice) {
    searchQuery['pricing.amount'] = {};
    if (filters.minPrice) searchQuery['pricing.amount'].$gte = filters.minPrice;
    if (filters.maxPrice) searchQuery['pricing.amount'].$lte = filters.maxPrice;
  }
  
  // Rating filter
  if (filters.minRating) {
    searchQuery['stats.averageRating'] = { $gte: filters.minRating };
  }
  
  // Sort options
  const sortOptions = {};
  switch (filters.sortBy) {
    case 'price_low':
      sortOptions['pricing.amount'] = 1;
      break;
    case 'price_high':
      sortOptions['pricing.amount'] = -1;
      break;
    case 'rating':
      sortOptions['stats.averageRating'] = -1;
      break;
    case 'popularity':
      sortOptions['stats.totalBookings'] = -1;
      break;
    default:
      sortOptions.createdAt = -1;
  }
  
  return this.find(searchQuery)
    .populate('provider', 'name avatar serviceProviderInfo.rating serviceProviderInfo.isVerified')
    .sort(sortOptions)
    .limit(filters.limit || 20);
};

module.exports = mongoose.model('Service', serviceSchema);