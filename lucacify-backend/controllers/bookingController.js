// controllers/bookingController.js - Production Service Booking Controller
const Booking = require('../models/Booking');
const User = require('../models/User');
const Pet = require('../models/Pet');
const Notification = require('../models/Notification');
const mongoose = require('mongoose');

// Create a new booking (maintains original API structure)
exports.createBooking = async (req, res) => {
  try {
    const {
      serviceType,
      providerId,
      petId,
      pickupLocation,
      dropoffLocation,
      scheduledDateTime,
      pickupDateTime,
      duration,
      specialRequests,
      notifyOnAcceptance = true
    } = req.body;

    const userId = req.user.id;

    // Validate required fields
    if (!serviceType || !providerId || !petId || !pickupLocation || !scheduledDateTime) {
      return res.status(400).json({
        success: false,
        message: 'Missing required booking information'
      });
    }

    // Validate ObjectIds
    if (!mongoose.isValidObjectId(providerId) || !mongoose.isValidObjectId(petId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid provider or pet ID'
      });
    }

    // Check if user exists and get user data
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if pet exists and belongs to user
    const pet = await Pet.findOne({ _id: petId, owner: userId, status: 'active' });
    if (!pet) {
      return res.status(404).json({
        success: false,
        message: 'Pet not found or does not belong to user'
      });
    }

    // Get service provider details
    const providerUser = await User.findById(providerId);
    if (!providerUser || !providerUser.serviceProviderProfile) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    // Check if provider offers the requested service
    if (!providerUser.serviceProviderProfile.services.includes(serviceType)) {
      return res.status(400).json({
        success: false,
        message: 'Service provider does not offer this service'
      });
    }

    // Calculate pricing based on duration and service type
    const calculatePricing = (duration, provider) => {
      const hourlyRate = provider.pricing?.hourlyRate || 25;
      const dayRate = provider.pricing?.dayRate || 150;
      
      let baseAmount = 0;
      let priceUnit = 'per_hour';

      if (duration >= 8) {
        // Full day rate for 8+ hours
        baseAmount = dayRate;
        priceUnit = 'per_day';
      } else {
        baseAmount = hourlyRate * duration;
        priceUnit = 'per_hour';
      }

      const serviceCharge = baseAmount * 0.1; // 10% service charge
      const tax = (baseAmount + serviceCharge) * 0.075; // 7.5% tax
      const totalAmount = baseAmount + serviceCharge + tax;

      return {
        baseAmount,
        serviceCharge,
        tax,
        totalAmount: Math.round(totalAmount * 100) / 100, // Round to 2 decimal places
        currency: 'USD',
        priceUnit
      };
    };

    const pricing = calculatePricing(duration || 2, providerUser.serviceProviderProfile);

    // Generate unique booking number
    const bookingNumber = `LCF${Date.now().toString().slice(-6)}${Math.random().toString(36).substr(2, 3).toUpperCase()}`;

    // Create booking object
    const newBooking = new Booking({
      bookingNumber,
      customer: userId,
      provider: providerUser._id,
      serviceProvider: providerUser.serviceProviderProfile,
      pet: petId,
      serviceType,
      status: 'pending',
      
      // Location details
      pickupLocation: {
        address: pickupLocation.address || pickupLocation,
        coordinates: pickupLocation.coordinates || { lat: 0, lng: 0 },
        instructions: pickupLocation.instructions || ''
      },
      dropoffLocation: dropoffLocation ? {
        address: dropoffLocation.address || dropoffLocation,
        coordinates: dropoffLocation.coordinates || { lat: 0, lng: 0 },
        instructions: dropoffLocation.instructions || ''
      } : null,

      // Scheduling
      scheduledDateTime: new Date(scheduledDateTime),
      pickupDateTime: pickupDateTime ? new Date(pickupDateTime) : new Date(scheduledDateTime),
      duration: duration || 2,

      // Pricing
      pricing,

      // Additional details
      specialRequests: specialRequests || '',
      notifyOnAcceptance,

      // Payment status
      payment: {
        status: 'pending',
        method: null,
        transactionId: null,
        paymentReference: null
      },

      // Metadata
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Save booking
    const savedBooking = await newBooking.save();

    // Create notification for service provider
    await Notification.createNotification(
      providerUser._id,
      'new_booking_request',
      'New Booking Request',
      `${user.name} has requested ${serviceType} service for ${pet.name}`,
      {
        relatedEntity: {
          type: 'booking',
          id: savedBooking._id
        },
        priority: 'high'
      }
    );

    // Update provider stats (handle via User model method if available)
    // providerUser.incrementServiceProviderStats('booking_requests');

    // Populate response data
    const bookingResponse = {
      id: savedBooking._id,
      bookingNumber: savedBooking.bookingNumber,
      serviceType: savedBooking.serviceType,
      status: savedBooking.status,
      provider: {
        id: providerUser._id,
        name: providerUser.serviceProviderProfile.displayName || providerUser.name
      },
      pet: {
        id: pet._id,
        name: pet.name,
        type: pet.type,
        image: pet.image_url
      },
      pickupLocation: savedBooking.pickupLocation,
      dropoffLocation: savedBooking.dropoffLocation,
      scheduledDateTime: savedBooking.scheduledDateTime,
      pickupDateTime: savedBooking.pickupDateTime,
      duration: savedBooking.duration,
      pricing: savedBooking.pricing,
      specialRequests: savedBooking.specialRequests,
      payment: savedBooking.payment,
      createdAt: savedBooking.createdAt
    };

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: bookingResponse
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create booking',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get booking details by ID (maintains original API structure)
exports.getBookingById = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: userId
    })
    .populate('pet', 'name type image_url breed size')
    .populate('provider', 'name email phone avatar serviceProviderProfile.displayName serviceProviderProfile.profileImage');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const provider = {
      name: booking.provider?.serviceProviderProfile?.displayName || booking.provider?.name || 'Unknown Provider',
      phone: booking.provider?.phone || 'N/A',
      avatar: booking.provider?.serviceProviderProfile?.profileImage || booking.provider?.avatar || `https://placehold.co/100x100/E9D5FF/333333?text=${booking.provider?.name?.charAt(0) || 'P'}`
    };

    const bookingDetails = {
      id: booking._id,
      bookingNumber: booking.bookingNumber,
      serviceType: booking.serviceType,
      status: booking.status,
      provider,
      pet: booking.pet,
      pickupLocation: booking.pickupLocation,
      dropoffLocation: booking.dropoffLocation,
      scheduledDateTime: booking.scheduledDateTime,
      pickupDateTime: booking.pickupDateTime,
      duration: booking.duration,
      pricing: booking.pricing,
      specialRequests: booking.specialRequests,
      payment: booking.payment,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt
    };

    res.status(200).json({
      success: true,
      data: bookingDetails,
      message: 'Booking details retrieved successfully'
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve booking details',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get user's booking history (maintains original API structure)
exports.getUserBookings = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status, limit = 20, page = 1, serviceType } = req.query;

    const query = { customer: userId };
    
    if (status) {
      query.status = status;
    }
    
    if (serviceType) {
      query.serviceType = serviceType;
    }

    const skip = (page - 1) * limit;

    const [bookings, totalCount] = await Promise.all([
      Booking.find(query)
        .populate('pet', 'name type image_url')
        .populate('provider', 'name avatar serviceProviderProfile.displayName serviceProviderProfile.profileImage')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(skip),
      Booking.countDocuments(query)
    ]);

    const formattedBookings = bookings.map(booking => ({
      id: booking._id,
      bookingNumber: booking.bookingNumber,
      serviceType: booking.serviceType,
      status: booking.status,
      provider: {
        name: booking.provider?.serviceProviderProfile?.displayName || booking.provider?.name || 'Unknown Provider',
        avatar: booking.provider?.serviceProviderProfile?.profileImage || booking.provider?.avatar || `https://placehold.co/100x100/E9D5FF/333333?text=${booking.provider?.name?.charAt(0) || 'P'}`
      },
      pet: booking.pet,
      scheduledDateTime: booking.scheduledDateTime,
      pricing: booking.pricing,
      createdAt: booking.createdAt
    }));

    res.status(200).json({
      success: true,
      data: formattedBookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      },
      message: 'User bookings retrieved successfully'
    });

  } catch (error) {
    console.error('Get user bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user bookings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Update booking status (maintains original API structure)
exports.updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, reason } = req.body;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking status'
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ customer: userId }, { provider: userId }]
    })
    .populate('customer', 'name email')
    .populate('provider', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check permissions
    const isCustomer = booking.customer._id.toString() === userId;
    const isProvider = booking.provider._id.toString() === userId;

    if (!isCustomer && !isProvider) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking'
      });
    }

    // Update booking status
    const oldStatus = booking.status;
    booking.status = status;
    booking.updatedAt = new Date();
    
    if (reason) {
      booking.cancellationReason = reason;
    }

    await booking.save();

    // Create notification based on status change
    let notificationMessage = '';
    let recipientId = null;

    switch (status) {
      case 'confirmed':
        if (isProvider) {
          recipientId = booking.customer._id;
          notificationMessage = `Your booking ${booking.bookingNumber} has been confirmed`;
        }
        break;
      case 'in_progress':
        notificationMessage = `Your service for booking ${booking.bookingNumber} has started`;
        recipientId = isProvider ? booking.customer._id : booking.provider._id;
        break;
      case 'completed':
        notificationMessage = `Your booking ${booking.bookingNumber} has been completed`;
        recipientId = isProvider ? booking.customer._id : booking.provider._id;
        break;
      case 'cancelled':
        recipientId = isCustomer ? booking.provider._id : booking.customer._id;
        const cancelledBy = isCustomer ? booking.customer.name : booking.provider.name;
        notificationMessage = `${cancelledBy} has cancelled booking ${booking.bookingNumber}`;
        break;
    }

    if (notificationMessage && recipientId) {
      await Notification.createNotification(
        recipientId,
        'booking_status_update',
        'Booking Status Update',
        notificationMessage,
        {
          relatedEntity: {
            type: 'booking',
            id: booking._id
          },
          priority: status === 'cancelled' ? 'high' : 'medium'
        }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Booking status updated successfully',
      data: {
        bookingId: booking._id,
        status: booking.status,
        updatedAt: booking.updatedAt
      }
    });

  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update booking status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Cancel booking (maintains original API structure)
exports.cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { reason } = req.body;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(bookingId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID'
      });
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ customer: userId }, { provider: userId }]
    })
    .populate('customer', 'name email')
    .populate('provider', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if booking can be cancelled
    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking cannot be cancelled in current status'
      });
    }

    // Calculate cancellation fee based on time until service
    const calculateCancellationFee = (booking) => {
      const now = new Date();
      const scheduledTime = new Date(booking.scheduledDateTime);
      const hoursUntilService = (scheduledTime - now) / (1000 * 60 * 60);
      
      const totalAmount = booking.pricing.totalAmount;
      
      if (hoursUntilService > 24) {
        return 0; // Free cancellation
      } else if (hoursUntilService > 4) {
        return totalAmount * 0.25; // 25% fee
      } else {
        return totalAmount * 0.50; // 50% fee
      }
    };

    const cancellationFee = calculateCancellationFee(booking);

    // Update booking
    booking.status = 'cancelled';
    booking.cancellationReason = reason || 'Cancelled by customer';
    booking.cancelledAt = new Date();
    booking.updatedAt = new Date();
    booking.cancellationFee = cancellationFee;

    await booking.save();

    // Handle refund if payment was made
    let refundAmount = 0;
    if (booking.payment.status === 'completed') {
      refundAmount = booking.pricing.totalAmount - cancellationFee;
      booking.payment.refundAmount = refundAmount;
      booking.payment.refundedAt = new Date();
      await booking.save();
    }

    // Send notification to the other party
    const isCustomer = booking.customer._id.toString() === userId;
    const recipientId = isCustomer ? booking.provider._id : booking.customer._id;
    const cancelledBy = isCustomer ? booking.customer.name : booking.provider.name;

    await Notification.createNotification(
      recipientId,
      'booking_cancelled',
      'Booking Cancelled',
      `${cancelledBy} has cancelled booking ${booking.bookingNumber}`,
      {
        relatedEntity: {
          type: 'booking',
          id: booking._id
        },
        priority: 'high'
      }
    );

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        bookingId: booking._id,
        status: booking.status,
        cancelledAt: booking.cancelledAt,
        cancellationFee,
        refundAmount
      }
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel booking',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get service providers by service type (replaced ServiceProvider with User model)
exports.getServiceProviders = async (req, res) => {
  try {
    const { serviceType } = req.params;
    const { search, location, minRating, verifiedOnly, sortBy, limit = 20 } = req.query;

    // Build query for User model with serviceProviderProfile
    const query = {
      role: 'service_provider',
      'serviceProviderProfile.services': serviceType,
      'serviceProviderProfile.status': 'active'
    };

    if (minRating) {
      query['serviceProviderProfile.stats.rating'] = { $gte: parseFloat(minRating) };
    }

    if (verifiedOnly === 'true') {
      query['serviceProviderProfile.isVerified'] = true;
    }

    if (location) {
      query['serviceProviderProfile.location.city'] = new RegExp(location, 'i');
    }

    let providers = await User.find(query)
      .select('name email phone avatar serviceProviderProfile')
      .limit(parseInt(limit));

    // Apply search filter
    if (search) {
      providers = providers.filter(provider => 
        provider.serviceProviderProfile.displayName?.toLowerCase().includes(search.toLowerCase()) ||
        provider.serviceProviderProfile.about?.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Apply sorting
    switch (sortBy) {
      case 'rating':
        providers.sort((a, b) => (b.serviceProviderProfile.stats?.rating || 0) - (a.serviceProviderProfile.stats?.rating || 0));
        break;
      case 'experience':
        providers.sort((a, b) => (b.serviceProviderProfile.stats?.completedJobs || 0) - (a.serviceProviderProfile.stats?.completedJobs || 0));
        break;
      case 'price_low':
        providers.sort((a, b) => (a.serviceProviderProfile.pricing?.hourlyRate || 0) - (b.serviceProviderProfile.pricing?.hourlyRate || 0));
        break;
      case 'price_high':
        providers.sort((a, b) => (b.serviceProviderProfile.pricing?.hourlyRate || 0) - (a.serviceProviderProfile.pricing?.hourlyRate || 0));
        break;
      default:
        providers.sort((a, b) => (b.serviceProviderProfile.stats?.rating || 0) - (a.serviceProviderProfile.stats?.rating || 0));
    }

    // Format for frontend
    const formattedProviders = providers.map(provider => ({
      id: provider._id,
      name: provider.serviceProviderProfile.displayName || provider.name,
      isVerified: provider.serviceProviderProfile.isVerified,
      completedJobs: provider.serviceProviderProfile.stats?.completedJobs || 0,
      location: `${provider.serviceProviderProfile.location?.city || 'Unknown'}, ${provider.serviceProviderProfile.location?.state || 'Unknown'}`,
      profileImageUrl: provider.serviceProviderProfile.profileImage || `https://placehold.co/100x100/E9D5FF/333333?text=${provider.serviceProviderProfile.displayName?.charAt(0) || 'P'}`,
      services: provider.serviceProviderProfile.services || [],
      animals: provider.serviceProviderProfile.animals || [],
      about: provider.serviceProviderProfile.about || '',
      rating: provider.serviceProviderProfile.stats?.rating || 0,
      likes: provider.serviceProviderProfile.stats?.likes || 0,
      reviewsCount: provider.serviceProviderProfile.stats?.reviewsCount || 0,
      galleryImages: provider.serviceProviderProfile.galleryImages?.map(img => img.url) || [],
      pricing: provider.serviceProviderProfile.pricing || {}
    }));

    res.status(200).json({
      success: true,
      data: formattedProviders,
      total: formattedProviders.length,
      serviceType,
      message: 'Service providers fetched successfully'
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

// Get single service provider profile (replaced ServiceProvider with User model)
exports.getProviderProfile = async (req, res) => {
  try {
    const { providerId } = req.params;

    if (!mongoose.isValidObjectId(providerId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid provider ID'
      });
    }

    const provider = await User.findOne({
      _id: providerId,
      role: 'service_provider'
    })
    .select('name email avatar serviceProviderProfile')
    .populate('serviceProviderProfile.reviews.customer', 'name avatar');

    if (!provider || !provider.serviceProviderProfile) {
      return res.status(404).json({
        success: false,
        message: 'Service provider not found'
      });
    }

    // Increment view count if method exists
    if (provider.serviceProviderProfile.stats) {
      provider.serviceProviderProfile.stats.views = (provider.serviceProviderProfile.stats.views || 0) + 1;
      await provider.save();
    }

    // Format for frontend
    const formattedProvider = {
      id: provider._id,
      name: provider.serviceProviderProfile.displayName || provider.name,
      isVerified: provider.serviceProviderProfile.isVerified || false,
      completedJobs: provider.serviceProviderProfile.stats?.completedJobs || 0,
      location: `${provider.serviceProviderProfile.location?.city || 'Unknown'}, ${provider.serviceProviderProfile.location?.state || 'Unknown'}`,
      profileImageUrl: provider.serviceProviderProfile.profileImage || `https://placehold.co/128x128/E9D5FF/333333?text=${provider.serviceProviderProfile.displayName?.charAt(0) || 'P'}`,
      mainService: provider.serviceProviderProfile.primaryService || provider.serviceProviderProfile.services?.[0] || 'Pet care',
      otherServices: provider.serviceProviderProfile.services?.filter(s => s !== (provider.serviceProviderProfile.primaryService || provider.serviceProviderProfile.services?.[0])) || [],
      animals: provider.serviceProviderProfile.animals || [],
      about: provider.serviceProviderProfile.about || '',
      rating: provider.serviceProviderProfile.stats?.rating || 0,
      reviewsCount: provider.serviceProviderProfile.stats?.reviewsCount || 0,
      galleryImages: provider.serviceProviderProfile.galleryImages?.map(img => img.url) || [],
      reviews: (provider.serviceProviderProfile.reviews || []).slice(-10).map(review => ({
        customer: review.customer?.name || 'Anonymous',
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt
      })),
      pricing: provider.serviceProviderProfile.pricing || {},
      availability: provider.serviceProviderProfile.availability || {}
    };

    res.status(200).json({
      success: true,
      data: formattedProvider,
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