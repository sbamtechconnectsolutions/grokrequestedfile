// controllers/serviceController.js - PRODUCTION READY (FIXED)
const Service = require('../models/Service');
const User = require('../models/User');

// Service Categories Configuration (matches your frontend)
const SERVICE_CATEGORIES = [
  {
    _id: 'dog-walkers',
    name: 'Dog walkers',
    icon: 'PawPrint',
    slug: 'dog-walkers',
    bgColor: 'bg-orange-100/70',
    textColor: 'text-orange-600',
    category: 'dog_walking',
    pricing: {
      startingPrice: 1500,
      priceUnit: 'per_walk'
    }
  },
  {
    _id: 'pet-date',
    name: 'Pet date',
    icon: 'Heart',
    slug: 'pet-date',
    bgColor: 'bg-red-100/70',
    textColor: 'text-red-600',
    category: 'pet_sitting',
    pricing: {
      startingPrice: 2000,
      priceUnit: 'per_hour'
    }
  },
  {
    _id: 'dog-sitters',
    name: 'Dog sitters',
    icon: 'Users',
    slug: 'dog-sitters',
    bgColor: 'bg-yellow-100/70',
    textColor: 'text-yellow-600',
    category: 'pet_sitting',
    pricing: {
      startingPrice: 3000,
      priceUnit: 'per_day'
    }
  },
  {
    _id: 'trainer',
    name: 'Trainer',
    icon: 'Bone',
    slug: 'trainer',
    bgColor: 'bg-purple-100/70',
    textColor: 'text-purple-600',
    category: 'pet_training',
    pricing: {
      startingPrice: 5000,
      priceUnit: 'per_session'
    }
  },
  {
    _id: 'vets',
    name: 'Vets',
    icon: 'Stethoscope',
    slug: 'vets',
    bgColor: 'bg-teal-100/70',
    textColor: 'text-teal-600',
    category: 'veterinary',
    pricing: {
      startingPrice: 8000,
      priceUnit: 'per_consultation'
    }
  },
  {
    _id: 'grooming',
    name: 'Grooming',
    icon: 'PawPrint',
    slug: 'grooming',
    bgColor: 'bg-blue-100/70',
    textColor: 'text-blue-600',
    category: 'pet_grooming',
    pricing: {
      startingPrice: 4000,
      priceUnit: 'per_session'
    }
  },
  {
    _id: 'boarding',
    name: 'Boarding',
    icon: 'Home',
    slug: 'boarding',
    bgColor: 'bg-green-100/70',
    textColor: 'text-green-600',
    category: 'pet_boarding',
    pricing: {
      startingPrice: 6000,
      priceUnit: 'per_night'
    }
  },
  {
    _id: 'pet-care-givers',
    name: 'Pet care givers',
    icon: 'Users',
    slug: 'pet-care-givers',
    bgColor: 'bg-pink-100/70',
    textColor: 'text-pink-600',
    category: 'pet_sitting',
    pricing: {
      startingPrice: 3500,
      priceUnit: 'per_day'
    }
  }
];

// @desc    Get all service categories (for dashboard)
// @route   GET /api/services
// @access  Public
const getAllServices = async (req, res) => {
  try {
    // Get service categories with provider counts
    const servicesWithCounts = await Promise.all(
      SERVICE_CATEGORIES.map(async (serviceCategory) => {
        const providerCount = await User.countDocuments({
          role: 'service_provider',
          'serviceProviderProfile.status': 'active',
          'serviceProviderProfile.isVerified': true,
          $or: [
            { 'serviceProviderProfile.primaryService': serviceCategory.name },
            { 'serviceProviderProfile.services': serviceCategory.name }
          ]
        });

        return {
          ...serviceCategory,
          providerCount,
          isAvailable: providerCount > 0
        };
      })
    );

    res.status(200).json({
      success: true,
      data: servicesWithCounts,
      total: servicesWithCounts.length,
      message: 'Services fetched successfully'
    });
  } catch (error) {
    console.error('Get services error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch services',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get service providers by service slug (REAL DATA)
// @route   GET /api/services/:slug/providers
// @access  Public
const getServiceProviders = async (req, res) => {
  try {
    const { slug } = req.params;
    const { search, location, minRating, verifiedOnly, sortBy, limit = 20, page = 1 } = req.query;
    
    // Find the service category
    const serviceCategory = SERVICE_CATEGORIES.find(s => s.slug === slug);
    if (!serviceCategory) {
      return res.status(404).json({
        success: false,
        message: 'Service category not found'
      });
    }

    // Build query for service providers using User model
    const query = {
      role: 'service_provider',
      'serviceProviderProfile.status': 'active',
      $or: [
        { 'serviceProviderProfile.primaryService': serviceCategory.name },
        { 'serviceProviderProfile.services': serviceCategory.name }
      ]
    };

    // Apply filters
    if (search) {
      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { 'serviceProviderProfile.displayName': { $regex: search, $options: 'i' } },
          { 'serviceProviderProfile.about': { $regex: search, $options: 'i' } },
          { 'serviceProviderProfile.services': { $in: [new RegExp(search, 'i')] } }
        ]
      });
    }

    if (location) {
      query['serviceProviderProfile.location.city'] = { $regex: location, $options: 'i' };
    }

    if (minRating) {
      query['serviceProviderProfile.stats.rating'] = { $gte: parseFloat(minRating) };
    }

    if (verifiedOnly === 'true') {
      query['serviceProviderProfile.isVerified'] = true;
    }

    // Sorting
    let sortOptions = {};
    switch (sortBy) {
      case 'rating':
        sortOptions = { 'serviceProviderProfile.stats.rating': -1, 'serviceProviderProfile.stats.reviewsCount': -1 };
        break;
      case 'experience':
        sortOptions = { 'serviceProviderProfile.stats.completedJobs': -1 };
        break;
      case 'price_low':
        sortOptions = { 'serviceProviderProfile.pricing.hourlyRate': 1 };
        break;
      case 'price_high':
        sortOptions = { 'serviceProviderProfile.pricing.hourlyRate': -1 };
        break;
      default:
        sortOptions = { 'serviceProviderProfile.stats.rating': -1, 'serviceProviderProfile.stats.completedJobs': -1 };
    }

    // Pagination
    const skip = (page - 1) * limit;

    // Execute query
    const [providers, totalCount] = await Promise.all([
      User.find(query)
        .select('name email phone avatar serviceProviderProfile')
        .sort(sortOptions)
        .limit(parseInt(limit))
        .skip(skip)
        .lean(),
      User.countDocuments(query)
    ]);

    // Format response to match frontend expectations
    const formattedProviders = providers.map(provider => ({
      id: provider._id,
      name: provider.serviceProviderProfile.displayName || provider.name,
      isVerified: provider.serviceProviderProfile.isVerified || false,
      completedJobs: provider.serviceProviderProfile.stats?.completedJobs || 0,
      location: `${provider.serviceProviderProfile.location?.city || 'Unknown'}, ${provider.serviceProviderProfile.location?.state || 'Unknown'}`,
      profileImageUrl: provider.serviceProviderProfile.profileImage || provider.avatar || `https://placehold.co/100x100/E9D5FF/333333?text=${(provider.serviceProviderProfile.displayName || provider.name).charAt(0)}`,
      services: provider.serviceProviderProfile.services || [],
      animals: provider.serviceProviderProfile.animals || [],
      about: provider.serviceProviderProfile.about || '',
      rating: provider.serviceProviderProfile.stats?.rating || 0,
      likes: provider.serviceProviderProfile.stats?.likes || 0,
      reviewsCount: provider.serviceProviderProfile.stats?.reviewsCount || 0,
      galleryImages: provider.serviceProviderProfile.galleryImages?.map(img => img.url) || [],
      pricing: {
        hourlyRate: provider.serviceProviderProfile.pricing?.hourlyRate || 0,
        dayRate: provider.serviceProviderProfile.pricing?.dayRate || 0
      },
      availability: provider.serviceProviderProfile.availability || {}
    }));

    // Handle empty results
    if (formattedProviders.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
        total: 0,
        serviceType: slug,
        message: `No ${serviceCategory.name.toLowerCase()} providers available yet. Be the first to offer this service!`,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: 0,
          pages: 0
        }
      });
    }

    res.status(200).json({
      success: true,
      data: formattedProviders,
      total: totalCount,
      serviceType: slug,
      message: 'Service providers fetched successfully',
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });
    
  } catch (error) {
    console.error('Get service providers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service providers',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get single provider profile (REAL DATA)
// @route   GET /api/services/:slug/providers/:providerId
// @access  Public
const getProviderProfile = async (req, res) => {
  try {
    const { slug, providerId } = req.params;
    
    // Find the service category
    const serviceCategory = SERVICE_CATEGORIES.find(s => s.slug === slug);
    if (!serviceCategory) {
      return res.status(404).json({
        success: false,
        message: 'Service category not found'
      });
    }

    // Find provider using User model
    const provider = await User.findOne({
      _id: providerId,
      role: 'service_provider',
      'serviceProviderProfile.status': 'active'
    })
    .select('name email phone avatar serviceProviderProfile')
    .populate({
      path: 'serviceProviderProfile.reviews.customer',
      select: 'name avatar'
    })
    .lean();

    if (!provider || !provider.serviceProviderProfile) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    // Increment view count
    await User.findByIdAndUpdate(providerId, {
      $inc: { 'serviceProviderProfile.stats.views': 1 }
    });

    // Format response to match frontend expectations
    const detailedProvider = {
      id: provider._id,
      name: provider.serviceProviderProfile.displayName || provider.name,
      isVerified: provider.serviceProviderProfile.isVerified || false,
      completedJobs: provider.serviceProviderProfile.stats?.completedJobs || 0,
      location: `${provider.serviceProviderProfile.location?.city || 'Unknown'}, ${provider.serviceProviderProfile.location?.state || 'Unknown'}`,
      profileImageUrl: provider.serviceProviderProfile.profileImage || provider.avatar || `https://placehold.co/128x128/E9D5FF/333333?text=${(provider.serviceProviderProfile.displayName || provider.name).charAt(0)}`,
      mainService: provider.serviceProviderProfile.primaryService || 'Pet care',
      otherServices: provider.serviceProviderProfile.services?.filter(s => s !== provider.serviceProviderProfile.primaryService) || [],
      animals: provider.serviceProviderProfile.animals || [],
      about: provider.serviceProviderProfile.about || '',
      rating: provider.serviceProviderProfile.stats?.rating || 0,
      reviewsCount: provider.serviceProviderProfile.stats?.reviewsCount || 0,
      galleryImages: provider.serviceProviderProfile.galleryImages?.map(img => img.url) || [],
      pricing: {
        hourlyRate: provider.serviceProviderProfile.pricing?.hourlyRate || 0,
        dayRate: provider.serviceProviderProfile.pricing?.dayRate || 0
      },
      availability: provider.serviceProviderProfile.availability || {},
      experience: provider.serviceProviderProfile.experience || {},
      certifications: provider.serviceProviderProfile.certifications || [],
      reviews: provider.serviceProviderProfile.reviews?.slice(0, 5) || [], // Latest 5 reviews
      user: {
        name: provider.name,
        email: provider.email,
        phone: provider.phone
      }
    };
    
    res.status(200).json({
      success: true,
      data: detailedProvider,
      message: 'Provider profile fetched successfully'
    });
    
  } catch (error) {
    console.error('Get provider profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get provider availability (REAL DATA)
// @route   GET /api/services/:slug/providers/:providerId/availability
// @access  Public
const getProviderAvailability = async (req, res) => {
  try {
    const { slug, providerId } = req.params;
    const { date } = req.query;
    
    const provider = await User.findOne({
      _id: providerId,
      role: 'service_provider',
      'serviceProviderProfile.status': 'active'
    }).select('serviceProviderProfile.displayName serviceProviderProfile.availability serviceProviderProfile.pricing').lean();
    
    if (!provider || !provider.serviceProviderProfile) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        providerId: provider._id,
        providerName: provider.serviceProviderProfile.displayName,
        availability: provider.serviceProviderProfile.availability || {},
        pricing: provider.serviceProviderProfile.pricing || {}
      },
      message: 'Provider availability fetched successfully'
    });
    
  } catch (error) {
    console.error('Get provider availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch provider availability',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get service by slug (for backwards compatibility)
// @route   GET /api/services/:slug
// @access  Public
const getServiceBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    
    const service = SERVICE_CATEGORIES.find(s => s.slug === slug);
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Service not found'
      });
    }

    // Get provider count for this service
    const providerCount = await User.countDocuments({
      role: 'service_provider',
      'serviceProviderProfile.status': 'active',
      'serviceProviderProfile.isVerified': true,
      $or: [
        { 'serviceProviderProfile.primaryService': service.name },
        { 'serviceProviderProfile.services': service.name }
      ]
    });
    
    res.status(200).json({
      success: true,
      data: {
        ...service,
        providerCount,
        isAvailable: providerCount > 0
      },
      message: 'Service details fetched successfully'
    });
  } catch (error) {
    console.error('Get service by slug error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch service details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Search all providers across services
// @route   GET /api/services/search
// @access  Public
const searchProviders = async (req, res) => {
  try {
    const { 
      q, 
      service, 
      location, 
      minRating, 
      verifiedOnly, 
      sortBy, 
      limit = 20, 
      page = 1 
    } = req.query;

    const query = { 
      role: 'service_provider',
      'serviceProviderProfile.status': 'active' 
    };

    // Text search
    if (q) {
      query.$or = [
        { 'serviceProviderProfile.displayName': { $regex: q, $options: 'i' } },
        { 'serviceProviderProfile.about': { $regex: q, $options: 'i' } },
        { 'serviceProviderProfile.services': { $in: [new RegExp(q, 'i')] } }
      ];
    }

    // Service filter
    if (service) {
      query.$or = [
        { 'serviceProviderProfile.primaryService': service },
        { 'serviceProviderProfile.services': service }
      ];
    }

    // Apply other filters
    if (location) {
      query['serviceProviderProfile.location.city'] = { $regex: location, $options: 'i' };
    }

    if (minRating) {
      query['serviceProviderProfile.stats.rating'] = { $gte: parseFloat(minRating) };
    }

    if (verifiedOnly === 'true') {
      query['serviceProviderProfile.isVerified'] = true;
    }

    // Sorting
    let sortOptions = { 'serviceProviderProfile.stats.rating': -1, 'serviceProviderProfile.stats.completedJobs': -1 };
    if (sortBy === 'experience') {
      sortOptions = { 'serviceProviderProfile.stats.completedJobs': -1 };
    } else if (sortBy === 'price_low') {
      sortOptions = { 'serviceProviderProfile.pricing.hourlyRate': 1 };
    } else if (sortBy === 'price_high') {
      sortOptions = { 'serviceProviderProfile.pricing.hourlyRate': -1 };
    }

    const skip = (page - 1) * limit;

    const [providers, totalCount] = await Promise.all([
      User.find(query)
        .select('name avatar serviceProviderProfile')
        .sort(sortOptions)
        .limit(parseInt(limit))
        .skip(skip)
        .lean(),
      User.countDocuments(query)
    ]);

    const formattedProviders = providers.map(provider => ({
      id: provider._id,
      name: provider.serviceProviderProfile.displayName || provider.name,
      primaryService: provider.serviceProviderProfile.primaryService || 'Pet care',
      location: `${provider.serviceProviderProfile.location?.city || 'Unknown'}, ${provider.serviceProviderProfile.location?.state || 'Unknown'}`,
      rating: provider.serviceProviderProfile.stats?.rating || 0,
      completedJobs: provider.serviceProviderProfile.stats?.completedJobs || 0,
      isVerified: provider.serviceProviderProfile.isVerified || false,
      profileImageUrl: provider.serviceProviderProfile.profileImage || provider.avatar,
      pricing: provider.serviceProviderProfile.pricing || {}
    }));

    res.status(200).json({
      success: true,
      data: formattedProviders,
      total: totalCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      },
      message: 'Search results fetched successfully'
    });

  } catch (error) {
    console.error('Search providers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search providers',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

module.exports = {
  getAllServices,
  getServiceProviders,
  getProviderProfile,
  getProviderAvailability,
  getServiceBySlug,
  searchProviders
};