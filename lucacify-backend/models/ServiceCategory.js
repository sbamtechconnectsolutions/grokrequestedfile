// models/ServiceCategory.js - Service Categories for Dashboard (COMPLETELY FIXED)
const mongoose = require('mongoose');

const serviceCategorySchema = new mongoose.Schema({
  // Basic Information
  name: {
    type: String,
    required: [true, 'Service category name is required'],
    unique: true,
    trim: true
  },

  slug: {
    type: String,
    required: [true, 'Service category slug is required'],
    unique: true,
    trim: true,
    lowercase: true
  },

  description: {
    type: String,
    required: [true, 'Service category description is required'],
    trim: true
  },

  // UI Configuration
  icon: {
    type: String,
    required: [true, 'Icon is required'],
    trim: true
  },

  bgColor: {
    type: String,
    required: [true, 'Background color is required'],
    trim: true
  },

  textColor: {
    type: String,
    required: [true, 'Text color is required'],
    trim: true
  },

  // Category Classification
  category: {
    type: String,
    required: [true, 'Category type is required'],
    enum: [
      'dog_walking',
      'pet_sitting',
      'pet_grooming',
      'pet_training',
      'pet_boarding',
      'veterinary',
      'pet_transportation',
      'pet_photography',
      'pet_supplies',
      'other'
    ]
  },

  // Pricing Information
  pricing: {
    startingPrice: {
      type: Number,
      min: [0, 'Starting price cannot be negative'],
      required: [true, 'Starting price is required']
    },
    priceUnit: {
      type: String,
      required: [true, 'Price unit is required'],
      enum: [
        'per_hour',
        'per_day',
        'per_week',
        'per_month',
        'per_session',
        'per_walk',
        'per_consultation',
        'per_night',
        'fixed'
      ]
    },
    currency: {
      type: String,
      default: 'USD',
      enum: ['USD', 'NGN', 'GBP', 'EUR']
    }
  },

  // Requirements for Service Providers
  requirements: {
    petTypes: [{
      type: String,
      enum: ['dog', 'cat', 'bird', 'fish', 'rabbit', 'hamster', 'guinea_pig', 'reptile', 'other']
    }],
    
    experience: {
      type: String,
      enum: ['none', 'beginner', 'intermediate', 'expert'],
      default: 'beginner'
    },
    
    certification: {
      type: Boolean,
      default: false
    },
    
    backgroundCheck: {
      type: Boolean,
      default: false
    },
    
    insurance: {
      type: Boolean,
      default: false
    }
  },

  // Category Status
  isActive: {
    type: Boolean,
    default: true
  },

  isFeatured: {
    type: Boolean,
    default: false
  },

  // Display Order
  order: {
    type: Number,
    default: 0
  },

  // Statistics (calculated fields)
  stats: {
    totalProviders: { type: Number, default: 0 },
    activeProviders: { type: Number, default: 0 },
    verifiedProviders: { type: Number, default: 0 },
    totalBookings: { type: Number, default: 0 },
    averageRating: { type: Number, min: 0, max: 5, default: 0 },
    totalRevenue: { type: Number, default: 0 }
  },

  // SEO
  seo: {
    metaTitle: String,
    metaDescription: String,
    keywords: [String]
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
serviceCategorySchema.index({ slug: 1 });
serviceCategorySchema.index({ isActive: 1 });
serviceCategorySchema.index({ order: 1 });
serviceCategorySchema.index({ isFeatured: -1, order: 1 });

// Virtual for formatted price
serviceCategorySchema.virtual('formattedPrice').get(function() {
  const symbol = this.pricing.currency === 'USD' ? '$' : 
                 this.pricing.currency === 'NGN' ? '₦' : 
                 this.pricing.currency === 'GBP' ? '£' : 
                 this.pricing.currency === 'EUR' ? '€' : '';
  
  return `${symbol}${this.pricing.startingPrice}`;
});

// Virtual for provider availability
serviceCategorySchema.virtual('isAvailable').get(function() {
  return this.stats.activeProviders > 0;
});

// Pre-save middleware to generate slug
serviceCategorySchema.pre('save', function(next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  next();
});

// Method to update statistics
serviceCategorySchema.methods.updateStats = async function() {
  try {
    const ServiceProvider = require('./ServiceProvider');
    
    const totalProviders = await ServiceProvider.countDocuments({
      $or: [
        { primaryService: this.name },
        { services: this.name }
      ]
    });

    const activeProviders = await ServiceProvider.countDocuments({
      status: 'active',
      $or: [
        { primaryService: this.name },
        { services: this.name }
      ]
    });

    const verifiedProviders = await ServiceProvider.countDocuments({
      status: 'active',
      isVerified: true,
      $or: [
        { primaryService: this.name },
        { services: this.name }
      ]
    });

    this.stats.totalProviders = totalProviders;
    this.stats.activeProviders = activeProviders;
    this.stats.verifiedProviders = verifiedProviders;

    await this.save();
    return this.stats;
  } catch (error) {
    console.error('Error updating category stats:', error);
    throw error;
  }
};

// Static method to get active categories
serviceCategorySchema.statics.getActiveCategories = function() {
  return this.find({ isActive: true })
    .sort({ isFeatured: -1, order: 1 })
    .lean();
};

// Static method to get category with provider count
serviceCategorySchema.statics.getCategoryWithProviders = async function(slug) {
  try {
    const ServiceProvider = require('./ServiceProvider');
    
    const category = await this.findOne({ slug, isActive: true }).lean();
    if (!category) return null;

    const providerCount = await ServiceProvider.countDocuments({
      status: 'active',
      isVerified: true,
      $or: [
        { primaryService: category.name },
        { services: category.name }
      ]
    });

    return {
      ...category,
      providerCount,
      isAvailable: providerCount > 0
    };
  } catch (error) {
    console.error('Error getting category with providers:', error);
    throw error;
  }
};

// Static method to seed default categories
serviceCategorySchema.statics.seedDefaultCategories = async function() {
  try {
    // Check if categories already exist
    const existingCount = await this.countDocuments();
    if (existingCount > 0) {
      return { 
        success: true,
        message: 'Categories already exist', 
        count: existingCount 
      };
    }

    const defaultCategories = [
      {
        name: 'Dog walkers',
        slug: 'dog-walkers',
        description: 'Professional dog walking services for busy pet owners',
        icon: 'PawPrint',
        bgColor: 'bg-orange-100/70',
        textColor: 'text-orange-600',
        category: 'dog_walking',
        order: 1,
        pricing: { 
          startingPrice: 1500, 
          priceUnit: 'per_walk' 
        },
        requirements: { 
          petTypes: ['dog'], 
          experience: 'beginner' 
        }
      },
      {
        name: 'Pet date',
        slug: 'pet-date',
        description: 'Social meetups and playdates for your pets',
        icon: 'Heart',
        bgColor: 'bg-red-100/70',
        textColor: 'text-red-600',
        category: 'pet_sitting',
        order: 2,
        pricing: { 
          startingPrice: 2000, 
          priceUnit: 'per_hour' 
        },
        requirements: { 
          petTypes: ['dog', 'cat'], 
          experience: 'none' 
        }
      },
      {
        name: 'Dog sitters',
        slug: 'dog-sitters',
        description: 'Reliable pet sitting services in your home or theirs',
        icon: 'Users',
        bgColor: 'bg-yellow-100/70',
        textColor: 'text-yellow-600',
        category: 'pet_sitting',
        order: 3,
        pricing: { 
          startingPrice: 3000, 
          priceUnit: 'per_day' 
        },
        requirements: { 
          petTypes: ['dog', 'cat'], 
          experience: 'intermediate', 
          certification: true 
        }
      },
      {
        name: 'Trainer',
        slug: 'trainer',
        description: 'Professional pet training and behavior modification',
        icon: 'Bone',
        bgColor: 'bg-purple-100/70',
        textColor: 'text-purple-600',
        category: 'pet_training',
        order: 4,
        pricing: { 
          startingPrice: 5000, 
          priceUnit: 'per_session' 
        },
        requirements: { 
          petTypes: ['dog', 'cat'], 
          experience: 'expert', 
          certification: true 
        }
      },
      {
        name: 'Vets',
        slug: 'vets',
        description: 'Licensed veterinary services and health checkups',
        icon: 'Stethoscope',
        bgColor: 'bg-teal-100/70',
        textColor: 'text-teal-600',
        category: 'veterinary',
        order: 5,
        pricing: { 
          startingPrice: 8000, 
          priceUnit: 'per_consultation' 
        },
        requirements: { 
          petTypes: ['dog', 'cat', 'bird', 'rabbit', 'hamster'], 
          experience: 'expert', 
          certification: true 
        }
      },
      {
        name: 'Grooming',
        slug: 'grooming',
        description: 'Professional pet grooming and spa services',
        icon: 'PawPrint',
        bgColor: 'bg-blue-100/70',
        textColor: 'text-blue-600',
        category: 'pet_grooming',
        order: 6,
        pricing: { 
          startingPrice: 4000, 
          priceUnit: 'per_session' 
        },
        requirements: { 
          petTypes: ['dog', 'cat'], 
          experience: 'intermediate' 
        }
      },
      {
        name: 'Boarding',
        slug: 'boarding',
        description: 'Safe and comfortable pet boarding facilities',
        icon: 'Home',
        bgColor: 'bg-green-100/70',
        textColor: 'text-green-600',
        category: 'pet_boarding',
        order: 7,
        pricing: { 
          startingPrice: 6000, 
          priceUnit: 'per_night' 
        },
        requirements: { 
          petTypes: ['dog', 'cat', 'bird', 'rabbit'], 
          experience: 'intermediate', 
          certification: true 
        }
      },
      {
        name: 'Pet care givers',
        slug: 'pet-care-givers',
        description: 'General pet care and companion services',
        icon: 'Users',
        bgColor: 'bg-pink-100/70',
        textColor: 'text-pink-600',
        category: 'pet_sitting',
        order: 8,
        pricing: { 
          startingPrice: 3500, 
          priceUnit: 'per_day' 
        },
        requirements: { 
          petTypes: ['dog', 'cat', 'bird', 'rabbit', 'hamster'], 
          experience: 'beginner' 
        }
      }
    ];

    const categories = await this.create(defaultCategories);
    return { 
      success: true,
      message: 'Default categories seeded successfully', 
      count: categories.length, 
      data: categories 
    };
  } catch (error) {
    console.error('Error seeding default categories:', error);
    throw error;
  }
};

module.exports = mongoose.model('ServiceCategory', serviceCategorySchema);