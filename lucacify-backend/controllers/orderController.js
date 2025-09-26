// controllers/orderController.js
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const mongoose = require('mongoose');

// Create new order from cart items
const createOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      selectedItems, 
      paymentMethod = 'flutterwave',
      shippingAddress,
      customerNotes 
    } = req.body;

    // Validate input
    if (!selectedItems || !Array.isArray(selectedItems) || selectedItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select items to order'
      });
    }

    if (!['flutterwave', 'paystack', 'stripe', 'bitcoin'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method'
      });
    }

    // Get user's cart
    const cart = await Cart.findOne({ userId })
      .populate({
        path: 'items.productId',
        select: 'name images price discountPrice inStock stockQuantity'
      });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is empty'
      });
    }

    // Filter selected items and validate
    const orderItems = [];
    let subtotal = 0;

    for (const productId of selectedItems) {
      const cartItem = cart.items.find(item => 
        item.productId._id.toString() === productId
      );

      if (!cartItem) {
        return res.status(400).json({
          success: false,
          message: `Product ${productId} not found in cart`
        });
      }

      const product = cartItem.productId;

      // Check stock availability
      if (!product.inStock || product.stockQuantity < cartItem.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}`
        });
      }

      const unitPrice = product.discountPrice || product.price;
      const totalPrice = unitPrice * cartItem.quantity;

      orderItems.push({
        productId: product._id,
        productName: product.name,
        productImage: product.images[0] || '',
        quantity: cartItem.quantity,
        unitPrice,
        totalPrice
      });

      subtotal += totalPrice;
    }

    // Calculate totals
    const deliveryFee = 13; // Fixed delivery fee
    const tax = 0; // No tax for now
    const discount = 0; // No discount for now
    const totalAmount = subtotal + deliveryFee + tax - discount;

    // Get user address if not provided
    let finalShippingAddress = shippingAddress;
    if (!finalShippingAddress) {
      const user = await User.findById(userId);
      if (user && user.address) {
        finalShippingAddress = {
          fullName: user.name,
          phone: user.phone || '',
          address: user.address,
          city: user.city || '',
          state: user.state || '',
          zipCode: user.zipCode || '',
          country: user.country || 'Nigeria'
        };
      } else {
        return res.status(400).json({
          success: false,
          message: 'Shipping address is required'
        });
      }
    }

    // Create order
    const order = new Order({
      userId,
      items: orderItems,
      subtotal,
      deliveryFee,
      tax,
      discount,
      totalAmount,
      paymentMethod,
      shippingAddress: finalShippingAddress,
      customerNotes,
      estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
    });

    await order.save();

    // Generate payment reference for integration with payment gateways
    const paymentReference = `LUC_${order.orderId}_${Date.now()}`;
    order.paymentReference = paymentReference;
    await order.save();

    // Remove ordered items from cart
    cart.items = cart.items.filter(item => 
      !selectedItems.includes(item.productId._id.toString())
    );
    await cart.save();

    // Reserve stock (reduce available quantity)
    for (const orderItem of orderItems) {
      await Product.findByIdAndUpdate(
        orderItem.productId,
        { $inc: { stockQuantity: -orderItem.quantity } }
      );
    }

    res.status(201).json({
      success: true,
      data: {
        order,
        paymentReference,
        paymentUrl: generatePaymentUrl(paymentMethod, order) // You'll need to implement this
      },
      message: 'Order created successfully'
    });

  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: error.message
    });
  }
};

// Get user's orders
const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      page = 1, 
      limit = 10, 
      status,
      startDate,
      endDate 
    } = req.query;

    // Build filter
    const filter = { userId };
    
    if (status) {
      filter.status = status;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Order.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: orders,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      },
      message: 'Orders retrieved successfully'
    });

  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve orders',
      error: error.message
    });
  }
};

// Get single order details
const getOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderId } = req.params;

    let order;

    // Check if orderId is MongoDB ObjectId or custom orderId
    if (mongoose.Types.ObjectId.isValid(orderId)) {
      order = await Order.findOne({ _id: orderId, userId });
    } else {
      order = await Order.findOne({ orderId, userId });
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: order,
      message: 'Order retrieved successfully'
    });

  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve order',
      error: error.message
    });
  }
};

// Track order
const trackOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;

    let order;
    if (mongoose.Types.ObjectId.isValid(orderId)) {
      order = await Order.findOne({ _id: orderId, userId });
    } else {
      order = await Order.findOne({ orderId, userId });
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Create tracking information
    const trackingInfo = {
      orderId: order.orderId,
      status: order.status,
      paymentStatus: order.paymentStatus,
      trackingNumber: order.trackingNumber,
      estimatedDelivery: order.estimatedDelivery,
      actualDelivery: order.actualDelivery,
      statusHistory: order.statusHistory,
      currentLocation: generateCurrentLocation(order), // You'll implement this
      timeline: generateTrackingTimeline(order) // You'll implement this
    };

    res.json({
      success: true,
      data: trackingInfo,
      message: 'Order tracking retrieved successfully'
    });

  } catch (error) {
    console.error('Track order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to track order',
      error: error.message
    });
  }
};

// Cancel order
const cancelOrder = async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderId } = req.params;
    const { reason } = req.body;

    const order = await Order.findOne({
      $or: [{ _id: orderId }, { orderId }],
      userId
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order can be cancelled
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled at this stage'
      });
    }

    // Update order status
    order.status = 'cancelled';
    order.statusHistory.push({
      status: 'cancelled',
      timestamp: new Date(),
      note: reason || 'Cancelled by customer'
    });

    await order.save();

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(
        item.productId,
        { $inc: { stockQuantity: item.quantity } }
      );
    }

    res.json({
      success: true,
      data: order,
      message: 'Order cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
      error: error.message
    });
  }
};

// Helper function to generate payment URL (integrate with your payment gateways)
const generatePaymentUrl = (paymentMethod, order) => {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  
  switch (paymentMethod) {
    case 'flutterwave':
      return `${baseUrl}/payment/flutterwave?ref=${order.paymentReference}`;
    case 'paystack':
      return `${baseUrl}/payment/paystack?ref=${order.paymentReference}`;
    case 'stripe':
      return `${baseUrl}/payment/stripe?ref=${order.paymentReference}`;
    case 'bitcoin':
      return `${baseUrl}/payment/bitcoin?ref=${order.paymentReference}`;
    default:
      return `${baseUrl}/payment?ref=${order.paymentReference}`;
  }
};

// Helper function to generate current location based on order status
const generateCurrentLocation = (order) => {
  const locations = {
    pending: 'Order Processing Center',
    confirmed: 'Warehouse - Preparing for Shipment',
    processing: 'Warehouse - Packaging',
    shipped: 'In Transit - Last Location: Distribution Center',
    delivered: 'Delivered to Customer',
    cancelled: 'Order Cancelled'
  };

  return locations[order.status] || 'Location Unknown';
};

// Helper function to generate tracking timeline
const generateTrackingTimeline = (order) => {
  const timeline = [];
  
  // Add status history to timeline
  order.statusHistory.forEach(history => {
    timeline.push({
      status: history.status,
      timestamp: history.timestamp,
      description: getStatusDescription(history.status),
      note: history.note,
      completed: true
    });
  });

  // Add upcoming statuses
  const statusFlow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentStatusIndex = statusFlow.indexOf(order.status);
  
  for (let i = currentStatusIndex + 1; i < statusFlow.length; i++) {
    timeline.push({
      status: statusFlow[i],
      timestamp: null,
      description: getStatusDescription(statusFlow[i]),
      note: null,
      completed: false
    });
  }

  return timeline;
};

// Helper function to get status descriptions
const getStatusDescription = (status) => {
  const descriptions = {
    pending: 'Order received and awaiting confirmation',
    confirmed: 'Order confirmed and being prepared',
    processing: 'Items are being packed for shipment',
    shipped: 'Order has been shipped and is on the way',
    delivered: 'Order has been delivered successfully',
    cancelled: 'Order has been cancelled'
  };

  return descriptions[status] || 'Status update';
};

// Get order statistics for user
const getOrderStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const stats = await Order.aggregate([
      { $match: { userId: mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' }
        }
      }
    ]);

    const totalOrders = await Order.countDocuments({ userId });
    const totalSpent = await Order.aggregate([
      { $match: { userId: mongoose.Types.ObjectId(userId), status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } }
    ]);

    const recentOrders = await Order.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('orderId status totalAmount createdAt');

    res.json({
      success: true,
      data: {
        statusBreakdown: stats,
        totalOrders,
        totalSpent: totalSpent[0]?.total || 0,
        recentOrders
      },
      message: 'Order statistics retrieved successfully'
    });

  } catch (error) {
    console.error('Get order stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve order statistics',
      error: error.message
    });
  }
};

module.exports = {
  createOrder,
  getUserOrders,
  getOrder,
  trackOrder,
  cancelOrder,
  getOrderStats
};