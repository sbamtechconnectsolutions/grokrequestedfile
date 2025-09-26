// controllers/trackController.js - Enhanced Track Controller with Updated Model Integration
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const User = require('../models/User');
const Message = require('../models/Message');
const mongoose = require('mongoose');

// Get user's comprehensive tracking data
const getUserTrackingData = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type, status, limit = 20, page = 1 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    let trackingData = {
      serviceBookings: [],
      productOrders: [],
      summary: {
        totalBookings: 0,
        totalOrders: 0,
        ongoingServices: 0,
        pendingProducts: 0,
        awaitingSessions: 0
      }
    };

    // Build filters
    const bookingFilter = { customer: mongoose.Types.ObjectId(userId) };
    const orderFilter = { customer: mongoose.Types.ObjectId(userId) };

    if (status) {
      bookingFilter.status = status;
      orderFilter.status = status;
    }

    // Get service bookings
    if (!type || type === 'services') {
      const [bookings, bookingCount] = await Promise.all([
        Booking.find(bookingFilter)
          .populate('provider', 'name avatar location rating email phone')
          .populate('service', 'title category pricing')
          .populate('pets.pet', 'name type breed')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Booking.countDocuments(bookingFilter)
      ]);

      trackingData.serviceBookings = bookings.map(booking => ({
        _id: booking._id,
        bookingNumber: booking.bookingNumber,
        serviceType: booking.service?.title || booking.serviceType || 'Service',
        provider: {
          _id: booking.provider?._id,
          name: booking.provider?.name || 'Service Provider',
          profileImg: booking.provider?.avatar,
          location: booking.provider?.location || 'Location not set',
          isVerified: booking.provider?.isVerified || false,
          rating: booking.provider?.rating || 0,
          email: booking.provider?.email,
          phone: booking.provider?.phone
        },
        status: booking.status,
        pickupTime: booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit', 
          hour12: true 
        }) : 'TBD',
        dropoffTime: booking.scheduledDate && booking.duration ? 
          new Date(booking.scheduledDate.getTime() + booking.duration * 60000).toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: true 
          }) : 'TBD',
        pickupDate: booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleDateString() : 'TBD',
        dropoffDate: booking.scheduledDate && booking.duration ? 
          new Date(booking.scheduledDate.getTime() + booking.duration * 60000).toLocaleDateString() : 'TBD',
        totalAmount: booking.pricing?.totalAmount,
        paymentStatus: booking.payment?.status,
        currentLocation: booking.currentLocation || 'Location updating...',
        progressPercentage: booking.progressPercentage,
        timeRemaining: booking.timeRemaining,
        isDelayed: booking.isDelayed,
        createdAt: booking.createdAt
      }));

      trackingData.summary.totalBookings = bookingCount;
    }

    // Get product orders
    if (!type || type === 'orders') {
      const [orders, orderCount] = await Promise.all([
        Order.find(orderFilter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit)),
        Order.countDocuments(orderFilter)
      ]);

      trackingData.productOrders = orders.map(order => ({
        _id: order._id,
        orderNumber: order.orderNumber,
        items: order.items.map(item => ({
          product: {
            name: item.product.name,
            images: item.product.images || []
          },
          quantity: item.quantity,
          unitPrice: item.unitPrice
        })),
        status: order.status,
        paymentStatus: order.payment.status,
        pricing: {
          total: order.pricing.total
        },
        shippingAddress: {
          fullName: order.shippingAddress.fullName,
          street: order.shippingAddress.street,
          city: order.shippingAddress.city,
          state: order.shippingAddress.state
        },
        shipping: {
          trackingNumber: order.shipping.trackingNumber,
          estimatedDelivery: order.shipping.estimatedDelivery,
          actualDelivery: order.shipping.actualDelivery
        },
        createdAt: order.createdAt
      }));

      trackingData.summary.totalOrders = orderCount;
    }

    // Calculate summary statistics
    trackingData.summary.ongoingServices = trackingData.serviceBookings.filter(booking => 
      ['confirmed', 'in_progress'].includes(booking.status)
    ).length;

    trackingData.summary.pendingProducts = trackingData.productOrders.filter(order => 
      ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status)
    ).length;

    trackingData.summary.awaitingSessions = trackingData.serviceBookings.filter(booking => 
      booking.status === 'pending'
    ).length;

    res.json({
      success: true,
      data: trackingData,
      message: 'Tracking data retrieved successfully'
    });

  } catch (error) {
    console.error('Get tracking data error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve tracking data',
      error: error.message
    });
  }
};

// Track specific booking with real-time updates
const trackBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    const booking = await Booking.findOne({ 
      _id: bookingId, 
      $or: [
        { customer: mongoose.Types.ObjectId(userId) },
        { provider: mongoose.Types.ObjectId(userId) }
      ]
    })
      .populate('provider', 'name avatar location rating email phone')
      .populate('customer', 'name avatar email phone')
      .populate('service', 'title category description pricing')
      .populate('pets.pet', 'name type breed');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Enhanced tracking information
    const trackingInfo = {
      _id: booking._id,
      bookingNumber: booking.bookingNumber,
      serviceType: booking.service?.title || booking.serviceType,
      provider: {
        _id: booking.provider?._id,
        name: booking.provider?.name || 'Service Provider',
        profileImg: booking.provider?.avatar,
        location: booking.provider?.location,
        isVerified: booking.provider?.isVerified || false,
        rating: booking.provider?.rating || 0,
        email: booking.provider?.email,
        phone: booking.provider?.phone
      },
      customer: {
        _id: booking.customer?._id,
        name: booking.customer?.name,
        profileImg: booking.customer?.avatar,
        email: booking.customer?.email,
        phone: booking.customer?.phone
      },
      pets: booking.pets.map(petEntry => ({
        _id: petEntry.pet?._id,
        name: petEntry.pet?.name,
        type: petEntry.pet?.type,
        breed: petEntry.pet?.breed,
        specialInstructions: petEntry.specialInstructions,
        medicalNotes: petEntry.medicalNotes
      })),
      status: booking.status,
      paymentStatus: booking.payment?.status,
      pickupTime: booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        hour12: true 
      }) : 'TBD',
      dropoffTime: booking.scheduledDate && booking.duration ? 
        new Date(booking.scheduledDate.getTime() + booking.duration * 60000).toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit', 
          hour12: true 
        }) : 'TBD',
      pickupDate: booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleDateString() : 'TBD',
      dropoffDate: booking.scheduledDate && booking.duration ? 
        new Date(booking.scheduledDate.getTime() + booking.duration * 60000).toLocaleDateString() : 'TBD',
      totalAmount: booking.pricing?.totalAmount,
      currentLocation: booking.currentLocation || generateServiceLocation(booking),
      estimatedCompletion: booking.predictCompletionTime(),
      progressPercentage: booking.progressPercentage,
      timeRemaining: booking.timeRemaining,
      isDelayed: booking.isDelayed,
      delayMinutes: booking.qualityMetrics?.punctuality?.delayMinutes || 0,
      timeline: generateBookingTimeline(booking),
      serviceProgress: booking.serviceProgress || [],
      qualityScore: booking.calculateQualityScore(),
      liveTracking: {
        enabled: ['confirmed', 'in_progress'].includes(booking.status),
        coordinates: booking.currentCoordinates || null,
        lastUpdate: booking.lastLocationUpdate || new Date(),
        trackingUrl: booking.generateTrackingUrl()
      },
      location: {
        type: booking.location?.type,
        address: booking.location?.address,
        instructions: booking.location?.instructions,
        contactNumber: booking.location?.contactNumber
      },
      checkIn: booking.checkIn,
      checkOut: booking.checkOut
    };

    res.json({
      success: true,
      data: trackingInfo,
      message: 'Booking tracking retrieved successfully'
    });

  } catch (error) {
    console.error('Track booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track booking',
      error: error.message
    });
  }
};

// Enhanced order tracking with delivery updates
const trackOrderEnhanced = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    let order;
    if (mongoose.Types.ObjectId.isValid(orderId)) {
      order = await Order.findOne({ _id: orderId, customer: userId });
    } else {
      order = await Order.findOne({ orderNumber: orderId, customer: userId });
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Enhanced tracking information
    const trackingInfo = {
      _id: order._id,
      orderNumber: order.orderNumber,
      status: order.status,
      paymentStatus: order.payment.status,
      items: order.items.map(item => ({
        product: {
          name: item.product.name,
          images: item.product.images || []
        },
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      })),
      pricing: order.pricing,
      shippingAddress: order.shippingAddress,
      shipping: {
        trackingNumber: order.shipping.trackingNumber,
        carrier: order.shipping.carrier,
        method: order.shipping.method,
        estimatedDelivery: order.shipping.estimatedDelivery,
        actualDelivery: order.shipping.actualDelivery,
        shippedAt: order.shipping.shippedAt,
        deliveredAt: order.shipping.deliveredAt
      },
      timeline: generateOrderTimeline(order),
      currentLocation: generateOrderLocation(order),
      deliveryProgress: calculateDeliveryProgress(order),
      liveTracking: {
        enabled: order.status === 'shipped',
        trackingUrl: order.shipping.trackingNumber ? generateTrackingUrl(order.shipping.carrier, order.shipping.trackingNumber) : null,
        lastUpdate: order.updatedAt
      }
    };

    res.json({
      success: true,
      data: trackingInfo,
      message: 'Order tracking retrieved successfully'
    });

  } catch (error) {
    console.error('Enhanced track order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track order',
      error: error.message
    });
  }
};

// Release payment for completed service
const releasePayment = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findOne({ 
      _id: bookingId, 
      customer: mongoose.Types.ObjectId(userId) 
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Verify booking is completed and payment is held
    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot release payment for incomplete service'
      });
    }

    if (booking.payment?.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Payment not available for release'
      });
    }

    // Update payment status using enhanced model methods
    booking.payment.status = 'released';
    booking.payment.paymentReleasedAt = new Date();
    
    // Add to payment history
    booking.payment.paymentHistory.push({
      action: 'released',
      amount: booking.pricing.totalAmount,
      timestamp: new Date(),
      notes: 'Payment released by customer'
    });

    await booking.save();

    // TODO: Integrate with payment gateway to actually release funds
    // This would call your payment gateway's API to release the held funds

    res.json({
      success: true,
      data: {
        bookingId: booking._id,
        paymentStatus: booking.payment.status,
        releasedAt: booking.payment.paymentReleasedAt
      },
      message: 'Payment released successfully'
    });

  } catch (error) {
    console.error('Release payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to release payment',
      error: error.message
    });
  }
};

// Submit review and rating with enhanced categories
const submitReview = async (req, res) => {
  try {
    const { 
      bookingId, 
      rating, 
      comment, 
      categories = {},
      images = [],
      wouldRecommend 
    } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const booking = await Booking.findOne({ 
      _id: bookingId, 
      customer: mongoose.Types.ObjectId(userId) 
    }).populate('provider');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Verify booking is completed
    if (booking.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot review incomplete service'
      });
    }

    // Check if already reviewed
    if (booking.customerReview && booking.customerReview.rating) {
      return res.status(400).json({
        success: false,
        message: 'Service already reviewed'
      });
    }

    // Enhanced categories with defaults
    const reviewCategories = {
      communication: categories.communication || rating,
      punctuality: categories.punctuality || rating,
      quality: categories.quality || rating,
      professionalism: categories.professionalism || rating,
      value: categories.value || rating
    };

    // Add review using enhanced model method
    booking.addCustomerReview(rating, comment, images, reviewCategories);
    booking.customerReview.wouldRecommend = wouldRecommend !== undefined ? wouldRecommend : rating >= 4;
    
    await booking.save();

    // Update service provider's rating
    if (booking.provider) {
      try {
        const provider = await User.findById(booking.provider._id);
        if (provider) {
          // Calculate new rating (this depends on how you store provider ratings)
          const existingRating = provider.rating || 0;
          const existingReviewCount = provider.reviewCount || 0;
          const totalRating = (existingRating * existingReviewCount) + rating;
          const newReviewCount = existingReviewCount + 1;
          
          provider.rating = totalRating / newReviewCount;
          provider.reviewCount = newReviewCount;
          await provider.save();
        }
      } catch (error) {
        console.warn('Failed to update provider rating:', error);
      }
    }

    const qualityScore = booking.calculateQualityScore();

    res.json({
      success: true,
      data: {
        bookingId: booking._id,
        review: booking.customerReview,
        qualityScore,
        updatedProviderRating: booking.provider?.rating
      },
      message: 'Enhanced review submitted successfully'
    });

  } catch (error) {
    console.error('Submit review error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit review',
      error: error.message
    });
  }
};

// Get tracking conversation with real message integration
const getTrackingConversation = async (req, res) => {
  try {
    const { providerId } = req.params;
    const userId = req.user.id;
    const { page = 1, limit = 50 } = req.query;

    // Verify user has booking relationship with provider
    const hasBooking = await Booking.findOne({
      $or: [
        { customer: userId, provider: providerId },
        { customer: providerId, provider: userId }
      ],
      status: { $in: ['confirmed', 'in_progress', 'completed'] }
    });

    if (!hasBooking) {
      return res.status(403).json({
        success: false,
        message: 'No booking relationship with this provider'
      });
    }

    // Get real conversation data using enhanced Message model
    const messages = await Message.getConversation(userId, providerId, parseInt(limit), parseInt(page));
    
    // Get unread count
    const conversationId = [userId, providerId].sort().join('_');
    const unreadCount = await Message.countDocuments({
      conversationId,
      recipientId: userId,
      isRead: false
    });

    // Get tracking-specific messages
    const trackingMessages = await Message.getBookingMessages(hasBooking._id, 10);

    const conversation = {
      providerId,
      bookingId: hasBooking._id,
      bookingNumber: hasBooking.bookingNumber,
      messages: messages.map(msg => ({
        id: msg._id,
        senderId: msg.senderId._id || msg.senderId,
        senderName: msg.senderId.name,
        senderAvatar: msg.senderId.avatar,
        recipientId: msg.recipientId._id || msg.recipientId,
        message: msg.message,
        timestamp: msg.createdAt,
        timeAgo: msg.timeAgo,
        type: msg.type || 'text',
        isRead: msg.isRead,
        isTrackingUpdate: msg.isTrackingUpdate || false,
        isEmergency: msg.isEmergency || false,
        trackingData: msg.trackingData,
        urgencyLevel: msg.urgencyLevel,
        attachments: msg.attachments || []
      })),
      trackingMessages: trackingMessages.map(msg => ({
        id: msg._id,
        message: msg.message,
        timestamp: msg.createdAt,
        trackingData: msg.trackingData,
        type: msg.type
      })),
      unreadCount,
      pagination: {
        current: parseInt(page),
        limit: parseInt(limit),
        total: messages.length
      }
    };

    res.json({
      success: true,
      data: conversation,
      message: 'Tracking conversation retrieved successfully'
    });

  } catch (error) {
    console.error('Get tracking conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve tracking conversation',
      error: error.message
    });
  }
};

// Start communication session (voice/video)
const startCommunication = async (req, res) => {
  try {
    const { providerId, type } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!['voice', 'video'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid communication type'
      });
    }

    // Verify user has active booking with this provider
    const activeBooking = await Booking.findOne({
      customer: mongoose.Types.ObjectId(userId),
      provider: mongoose.Types.ObjectId(providerId),
      status: { $in: ['confirmed', 'in_progress'] }
    });

    if (!activeBooking) {
      return res.status(400).json({
        success: false,
        message: 'No active booking with this provider'
      });
    }

    // Generate communication session
    // This would integrate with WebRTC, Agora, Twilio, etc.
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const callUrl = `${process.env.FRONTEND_URL}/call/${sessionId}?type=${type}&provider=${providerId}&booking=${activeBooking._id}`;

    // Create system message for communication session
    await Message.sendMessage(
      userId,
      providerId,
      `${type.charAt(0).toUpperCase() + type.slice(1)} call session started`,
      {
        type: 'system',
        trackingData: {
          bookingId: activeBooking._id,
          bookingNumber: activeBooking.bookingNumber,
          updateType: 'communication'
        },
        metadata: {
          automaticallyGenerated: true,
          source: 'tracking_system'
        }
      }
    );

    res.json({
      success: true,
      data: {
        sessionId,
        callUrl,
        type,
        providerId,
        bookingId: activeBooking._id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60) // 1 hour
      },
      message: 'Communication session created successfully'
    });

  } catch (error) {
    console.error('Start communication error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to start communication',
      error: error.message
    });
  }
};

// Update booking location (for providers)
const updateBookingLocation = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { location, coordinates, accuracy } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      _id: bookingId,
      provider: userId,
      status: { $in: ['confirmed', 'in_progress'] }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Active booking not found or access denied'
      });
    }

    // Update location using enhanced model method
    await booking.updateLocation(location, coordinates, accuracy);

    // Send tracking update message to customer
    await Message.sendTrackingUpdate(
      bookingId,
      userId,
      booking.customer,
      {
        message: `Location update: ${location}`,
        type: 'location_update',
        currentLocation: location,
        coordinates,
        bookingNumber: booking.bookingNumber,
        serviceStatus: booking.status,
        updateType: 'location'
      }
    );

    res.json({
      success: true,
      data: {
        currentLocation: booking.currentLocation,
        coordinates: booking.currentCoordinates,
        lastUpdate: booking.lastLocationUpdate
      },
      message: 'Location updated successfully'
    });

  } catch (error) {
    console.error('Update booking location error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update location',
      error: error.message
    });
  }
};

// Update service progress (for providers)
const updateServiceProgress = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { milestone, completed, notes, images } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      _id: bookingId,
      provider: userId,
      status: { $in: ['confirmed', 'in_progress'] }
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Active booking not found or access denied'
      });
    }

    // Update progress using enhanced model method
    await booking.updateServiceProgress(milestone, completed, notes, images, userId);

    // Send tracking update message to customer
    await Message.sendTrackingUpdate(
      bookingId,
      userId,
      booking.customer,
      {
        message: `Service progress: ${milestone} ${completed ? 'completed' : 'updated'}`,
        type: 'progress_update',
        milestone,
        progressPercentage: booking.progressPercentage,
        bookingNumber: booking.bookingNumber,
        serviceStatus: booking.status,
        updateType: 'progress'
      }
    );

    res.json({
      success: true,
      data: {
        milestone,
        completed,
        progressPercentage: booking.progressPercentage,
        serviceProgress: booking.serviceProgress
      },
      message: 'Service progress updated successfully'
    });

  } catch (error) {
    console.error('Update service progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update service progress',
      error: error.message
    });
  }
};

// Helper function to generate service location based on status
const generateServiceLocation = (booking) => {
  const locations = {
    pending: 'Awaiting provider confirmation',
    confirmed: 'Provider preparing for service',
    in_progress: booking.currentLocation || 'Service in progress',
    completed: 'Service completed',
    cancelled: 'Service cancelled'
  };

  return locations[booking.status] || 'Location unknown';
};

// Helper function to generate booking timeline
const generateBookingTimeline = (booking) => {
  const timeline = [];
  
  // Add actual status history
  if (booking.statusHistory && booking.statusHistory.length > 0) {
    booking.statusHistory.forEach(history => {
      timeline.push({
        status: history.status,
        timestamp: history.timestamp,
        description: getBookingStatusDescription(history.status),
        reason: history.reason,
        notes: history.notes,
        completed: true
      });
    });
  }

  // Add upcoming statuses
  const statusFlow = ['pending', 'confirmed', 'in_progress', 'completed'];
  const currentStatusIndex = statusFlow.indexOf(booking.status);
  
  for (let i = currentStatusIndex + 1; i < statusFlow.length; i++) {
    timeline.push({
      status: statusFlow[i],
      timestamp: null,
      description: getBookingStatusDescription(statusFlow[i]),
      completed: false
    });
  }

  return timeline;
};

// Helper function to generate order timeline
const generateOrderTimeline = (order) => {
  const timeline = [];
  
  // Add status history
  if (order.statusHistory && order.statusHistory.length > 0) {
    order.statusHistory.forEach(history => {
      timeline.push({
        status: history.status,
        timestamp: history.timestamp,
        description: getOrderStatusDescription(history.status),
        note: history.reason,
        completed: true
      });
    });
  }

  return timeline;
};

// Helper function to generate order location
const generateOrderLocation = (order) => {
  const locations = {
    pending: 'Order Processing Center',
    confirmed: 'Warehouse - Preparing for Shipment',
    processing: 'Warehouse - Packaging Items',
    shipped: order.shipping.carrier ? `In Transit - ${order.shipping.carrier}` : 'In Transit',
    delivered: `Delivered to ${order.shippingAddress.city}`,
    cancelled: 'Order Cancelled'
  };

  return locations[order.status] || 'Location Unknown';
};

// Helper function to calculate delivery progress
const calculateDeliveryProgress = (order) => {
  const progressMap = {
    pending: 10,
    confirmed: 25,
    processing: 50,
    shipped: 75,
    delivered: 100,
    cancelled: 0
  };

  return progressMap[order.status] || 0;
};

// Helper function to generate tracking URL
const generateTrackingUrl = (carrier, trackingNumber) => {
  const trackingUrls = {
    'fedex': `https://www.fedex.com/apps/fedextrack/?tracknumbers=${trackingNumber}`,
    'ups': `https://www.ups.com/track?tracknum=${trackingNumber}`,
    'dhl': `https://www.dhl.com/en/express/tracking.html?AWB=${trackingNumber}`,
    'usps': `https://tools.usps.com/go/TrackConfirmAction?qtc_tLabels1=${trackingNumber}`,
    'default': `#tracking-${trackingNumber}`
  };

  return trackingUrls[carrier?.toLowerCase()] || trackingUrls.default;
};

// Helper function to get booking status descriptions
const getBookingStatusDescription = (status) => {
  const descriptions = {
    pending: 'Booking request submitted, awaiting provider confirmation',
    confirmed: 'Service confirmed and scheduled',
    in_progress: 'Service is currently being provided',
    completed: 'Service has been completed successfully',
    cancelled: 'Service booking has been cancelled',
    declined: 'Service booking was declined by provider',
    no_show: 'Customer did not show up for appointment',
    expired: 'Service booking has expired'
  };

  return descriptions[status] || 'Status update';
};
module.exports = {
  getUserTrackingData,
  trackBooking,
  trackOrderEnhanced,
  releasePayment,
  submitReview,
  getTrackingConversation,
  startCommunication,
  updateBookingLocation,
  updateServiceProgress
};