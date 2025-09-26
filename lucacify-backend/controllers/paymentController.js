// controllers/paymentController.js - Multi-Gateway Payment Integration (ENHANCED)
const Booking = require('../models/Booking');
const User = require('../models/User');
const Notification = require('../models/Notification');
const axios = require('axios');
const crypto = require('crypto');

// Payment Gateway Configurations
const PAYMENT_GATEWAYS = {
  flutterwave: {
    name: 'Flutterwave',
    currencies: ['USD', 'NGN', 'GBP', 'EUR'],
    apiUrl: 'https://api.flutterwave.com/v3',
    initialize: initializeFlutterwavePayment,
    verify: verifyFlutterwavePayment
  },
  paystack: {
    name: 'Paystack',
    currencies: ['NGN', 'USD', 'GBP'],
    apiUrl: 'https://api.paystack.co',
    initialize: initializePaystackPayment,
    verify: verifyPaystackPayment
  },
  stripe: {
    name: 'Stripe',
    currencies: ['USD', 'GBP', 'EUR'],
    apiUrl: 'https://api.stripe.com/v1',
    initialize: initializeStripePayment,
    verify: verifyStripePayment
  },
  bitcoin: {
    name: 'Bitcoin',
    currencies: ['BTC'],
    apiUrl: 'https://api.coinbase.com/v2',
    initialize: initializeBitcoinPayment,
    verify: verifyBitcoinPayment
  }
};

// Main payment initialization (supports multiple gateways)
exports.initializePayment = async (req, res) => {
  try {
    const { bookingId, paymentMethod, gateway = 'flutterwave', currency = 'USD' } = req.body;
    const userId = req.user.id;

    // Validate payment gateway
    if (!PAYMENT_GATEWAYS[gateway]) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported payment gateway'
      });
    }

    // Get booking details
    const booking = await Booking.findOne({
      _id: bookingId,
      customer: userId
    }).populate('customer', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if booking is in correct status
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: 'Booking cannot be paid for in current status'
      });
    }

    // Validate currency support for gateway
    const gatewayConfig = PAYMENT_GATEWAYS[gateway];
    if (!gatewayConfig.currencies.includes(currency)) {
      return res.status(400).json({
        success: false,
        message: `${gatewayConfig.name} does not support ${currency} currency`
      });
    }

    // Initialize payment with selected gateway
    const paymentData = await gatewayConfig.initialize(booking, paymentMethod, currency);

    // Update booking with payment information
    booking.payment.method = paymentMethod;
    booking.payment.status = 'processing';
    booking.payment.transactionId = paymentData.transactionRef;
    booking.payment.paymentReference = paymentData.paymentReference;
    booking.payment.paymentProvider = gateway;
    booking.payment.gateway = gateway;
    booking.payment.currency = currency;

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Payment initialized successfully',
      data: {
        gateway: gatewayConfig.name,
        paymentUrl: paymentData.paymentUrl,
        transactionRef: paymentData.transactionRef,
        amount: booking.pricing.totalAmount,
        currency: currency,
        qrCode: paymentData.qrCode, // For Bitcoin payments
        paymentAddress: paymentData.paymentAddress // For Bitcoin payments
      }
    });

  } catch (error) {
    console.error('Initialize payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize payment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Payment initialization failed'
    });
  }
};

// Flutterwave Payment Initialization
async function initializeFlutterwavePayment(booking, paymentMethod, currency) {
  const txRef = `lucacify_flw_${booking._id}_${Date.now()}`;

  const payload = {
    tx_ref: txRef,
    amount: booking.pricing.totalAmount,
    currency: currency,
    redirect_url: `${process.env.FRONTEND_URL}/dashboard/user/bookings/${booking._id}/payment/success`,
    customer: {
      email: booking.customer.email,
      phonenumber: booking.customer.phone,
      name: booking.customer.name
    },
    customizations: {
      title: 'Lucacify Pet Care Service Payment',
      description: `Payment for ${booking.serviceType || 'Pet Care Service'}`,
      logo: `${process.env.BACKEND_URL}/logo.png`
    },
    meta: {
      booking_id: booking._id,
      user_id: booking.customer._id,
      service_type: booking.serviceType
    }
  };

  const response = await axios.post(
    'https://api.flutterwave.com/v3/payments',
    payload,
    {
      headers: {
        Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (response.data.status !== 'success') {
    throw new Error('Failed to initialize Flutterwave payment');
  }

  return {
    paymentUrl: response.data.data.link,
    transactionRef: txRef,
    paymentReference: response.data.data.tx_ref
  };
}

// Paystack Payment Initialization
async function initializePaystackPayment(booking, paymentMethod, currency) {
  const reference = `lucacify_psk_${booking._id}_${Date.now()}`;

  const payload = {
    reference: reference,
    amount: Math.round(booking.pricing.totalAmount * 100), // Paystack uses kobo/cents
    currency: currency,
    email: booking.customer.email,
    callback_url: `${process.env.FRONTEND_URL}/dashboard/user/bookings/${booking._id}/payment/success`,
    metadata: {
      booking_id: booking._id,
      user_id: booking.customer._id,
      service_type: booking.serviceType,
      customer_name: booking.customer.name,
      customer_phone: booking.customer.phone
    }
  };

  const response = await axios.post(
    'https://api.paystack.co/transaction/initialize',
    payload,
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  if (!response.data.status) {
    throw new Error('Failed to initialize Paystack payment');
  }

  return {
    paymentUrl: response.data.data.authorization_url,
    transactionRef: reference,
    paymentReference: response.data.data.reference
  };
}

// Stripe Payment Initialization
async function initializeStripePayment(booking, paymentMethod, currency) {
  const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  
  const sessionId = `lucacify_stripe_${booking._id}_${Date.now()}`;

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{
      price_data: {
        currency: currency.toLowerCase(),
        product_data: {
          name: `${booking.serviceType || 'Pet Care Service'}`,
          description: `Booking ${booking.bookingNumber}`,
        },
        unit_amount: Math.round(booking.pricing.totalAmount * 100), // Stripe uses cents
      },
      quantity: 1,
    }],
    mode: 'payment',
    success_url: `${process.env.FRONTEND_URL}/dashboard/user/bookings/${booking._id}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.FRONTEND_URL}/dashboard/user/bookings/${booking._id}/payment/cancelled`,
    metadata: {
      booking_id: booking._id.toString(),
      user_id: booking.customer._id.toString(),
      service_type: booking.serviceType
    }
  });

  return {
    paymentUrl: session.url,
    transactionRef: sessionId,
    paymentReference: session.id
  };
}

// Bitcoin Payment Initialization (using Coinbase Commerce)
async function initializeBitcoinPayment(booking, paymentMethod, currency) {
  const chargeId = `lucacify_btc_${booking._id}_${Date.now()}`;

  const payload = {
    name: `Pet Care Service - ${booking.serviceType}`,
    description: `Payment for booking ${booking.bookingNumber}`,
    pricing_type: 'fixed_price',
    local_price: {
      amount: booking.pricing.totalAmount.toString(),
      currency: 'USD' // Convert to USD for Bitcoin pricing
    },
    redirect_url: `${process.env.FRONTEND_URL}/dashboard/user/bookings/${booking._id}/payment/success`,
    cancel_url: `${process.env.FRONTEND_URL}/dashboard/user/bookings/${booking._id}/payment/cancelled`,
    metadata: {
      booking_id: booking._id.toString(),
      user_id: booking.customer._id.toString(),
      service_type: booking.serviceType
    }
  };

  const response = await axios.post(
    'https://api.commerce.coinbase.com/charges',
    payload,
    {
      headers: {
        'X-CC-Api-Key': process.env.COINBASE_API_KEY,
        'X-CC-Version': '2018-03-22',
        'Content-Type': 'application/json'
      }
    }
  );

  if (!response.data.data) {
    throw new Error('Failed to initialize Bitcoin payment');
  }

  return {
    paymentUrl: response.data.data.hosted_url,
    transactionRef: chargeId,
    paymentReference: response.data.data.id,
    qrCode: response.data.data.addresses?.bitcoin, // Bitcoin address QR
    paymentAddress: response.data.data.addresses?.bitcoin
  };
}

// Universal payment verification
exports.verifyPayment = async (req, res) => {
  try {
    const { transactionId } = req.params;
    const { gateway } = req.query;
    const userId = req.user.id;

    // Find booking by transaction ID
    const booking = await Booking.findOne({
      'payment.transactionId': transactionId,
      customer: userId
    }).populate('provider', 'name email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found for this payment'
      });
    }

    const paymentGateway = booking.payment.gateway || gateway || 'flutterwave';
    const gatewayConfig = PAYMENT_GATEWAYS[paymentGateway];

    if (!gatewayConfig) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment gateway'
      });
    }

    // Verify payment with respective gateway
    const verificationResult = await gatewayConfig.verify(booking);

    if (verificationResult.success) {
      // Update booking payment status
      booking.payment.status = 'completed';
      booking.payment.paidAt = new Date();
      booking.payment.paymentReference = verificationResult.paymentReference;

      // Update booking status if still pending
      if (booking.status === 'pending') {
        booking.status = 'confirmed';
      }

      await booking.save();

      // Create notification for service provider
      await Notification.createNotification(
        booking.provider._id,
        'payment_success',
        'Payment Received',
        `Payment of ${verificationResult.currency}${verificationResult.amount} received for booking ${booking.bookingNumber}`,
        {
          relatedEntity: {
            type: 'booking',
            id: booking._id
          },
          priority: 'normal'
        }
      );

      // Update user's total spent
      await User.findByIdAndUpdate(userId, {
        $inc: { totalSpent: verificationResult.amount }
      });

      res.status(200).json({
        success: true,
        message: 'Payment verified successfully',
        data: {
          bookingId: booking._id,
          bookingNumber: booking.bookingNumber,
          paymentStatus: 'completed',
          amount: verificationResult.amount,
          currency: verificationResult.currency,
          gateway: gatewayConfig.name,
          paidAt: booking.payment.paidAt
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Payment verification failed',
        data: verificationResult
      });
    }

  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify payment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Payment verification failed'
    });
  }
};

// Flutterwave Payment Verification
async function verifyFlutterwavePayment(booking) {
  const response = await axios.get(
    `https://api.flutterwave.com/v3/transactions/${booking.payment.transactionId}/verify`,
    {
      headers: {
        Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const success = response.data.status === 'success' && response.data.data.status === 'successful';
  
  return {
    success,
    amount: response.data.data?.amount || 0,
    currency: response.data.data?.currency || 'USD',
    paymentReference: response.data.data?.flw_ref,
    data: response.data
  };
}

// Paystack Payment Verification
async function verifyPaystackPayment(booking) {
  const response = await axios.get(
    `https://api.paystack.co/transaction/verify/${booking.payment.transactionId}`,
    {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    }
  );

  const success = response.data.status && response.data.data.status === 'success';
  
  return {
    success,
    amount: response.data.data?.amount ? response.data.data.amount / 100 : 0, // Convert from kobo
    currency: response.data.data?.currency || 'NGN',
    paymentReference: response.data.data?.reference,
    data: response.data
  };
}

// Stripe Payment Verification
async function verifyStripePayment(booking) {
  const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  
  try {
    const session = await stripe.checkout.sessions.retrieve(booking.payment.paymentReference);
    const success = session.payment_status === 'paid';
    
    return {
      success,
      amount: session.amount_total ? session.amount_total / 100 : 0, // Convert from cents
      currency: session.currency?.toUpperCase() || 'USD',
      paymentReference: session.payment_intent,
      data: session
    };
  } catch (error) {
    return {
      success: false,
      amount: 0,
      currency: 'USD',
      paymentReference: null,
      data: { error: error.message }
    };
  }
}

// Bitcoin Payment Verification
async function verifyBitcoinPayment(booking) {
  try {
    const response = await axios.get(
      `https://api.commerce.coinbase.com/charges/${booking.payment.paymentReference}`,
      {
        headers: {
          'X-CC-Api-Key': process.env.COINBASE_API_KEY,
          'X-CC-Version': '2018-03-22'
        }
      }
    );

    const charge = response.data.data;
    const success = charge.timeline?.some(event => event.status === 'COMPLETED');
    
    return {
      success,
      amount: parseFloat(charge.pricing?.local?.amount || 0),
      currency: charge.pricing?.local?.currency || 'USD',
      paymentReference: charge.id,
      data: charge
    };
  } catch (error) {
    return {
      success: false,
      amount: 0,
      currency: 'USD',
      paymentReference: null,
      data: { error: error.message }
    };
  }
}

// Get supported payment methods
exports.getPaymentMethods = async (req, res) => {
  try {
    const { currency = 'USD' } = req.query;

    const supportedGateways = Object.entries(PAYMENT_GATEWAYS)
      .filter(([key, gateway]) => gateway.currencies.includes(currency))
      .map(([key, gateway]) => ({
        id: key,
        name: gateway.name,
        currencies: gateway.currencies,
        isActive: true // You can add logic to check if keys are configured
      }));

    res.status(200).json({
      success: true,
      data: supportedGateways,
      message: 'Payment methods fetched successfully'
    });
  } catch (error) {
    console.error('Get payment methods error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment methods'
    });
  }
};

// Enhanced webhook handlers for all gateways
exports.handleFlutterwaveWebhook = async (req, res) => {
  try {
    const secretHash = process.env.FLUTTERWAVE_SECRET_HASH;
    const signature = req.headers['verif-hash'];

    if (!signature || signature !== secretHash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid webhook signature'
      });
    }

    await processWebhookEvent('flutterwave', req.body);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Flutterwave webhook error:', error);
    res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
};

exports.handlePaystackWebhook = async (req, res) => {
  try {
    const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(JSON.stringify(req.body)).digest('hex');
    const signature = req.headers['x-paystack-signature'];

    if (hash !== signature) {
      return res.status(401).json({
        success: false,
        message: 'Invalid webhook signature'
      });
    }

    await processWebhookEvent('paystack', req.body);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Paystack webhook error:', error);
    res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
};

exports.handleStripeWebhook = async (req, res) => {
  try {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const sig = req.headers['stripe-signature'];
    
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    
    await processWebhookEvent('stripe', event);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Stripe webhook error:', error);
    res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
};

exports.handleCoinbaseWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-cc-webhook-signature'];
    // Add Coinbase webhook verification logic here
    
    await processWebhookEvent('bitcoin', req.body);
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Coinbase webhook error:', error);
    res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
};

// Universal webhook event processor
async function processWebhookEvent(gateway, payload) {
  // Process webhook events for all gateways
  console.log(`Processing ${gateway} webhook event:`, payload.event || payload.type);
  
  // Add specific event processing logic for each gateway
  switch (gateway) {
    case 'flutterwave':
      if (payload.event === 'charge.completed') {
        await handlePaymentCompleted(payload.data);
      }
      break;
    case 'paystack':
      if (payload.event === 'charge.success') {
        await handlePaymentCompleted(payload.data);
      }
      break;
    case 'stripe':
      if (payload.type === 'checkout.session.completed') {
        await handlePaymentCompleted(payload.data.object);
      }
      break;
    case 'bitcoin':
      if (payload.type === 'charge:confirmed') {
        await handlePaymentCompleted(payload.data);
      }
      break;
  }
}

// Keep existing helper functions (handlePaymentCompleted, etc.)
const handlePaymentCompleted = async (paymentData) => {
  try {
    const booking = await Booking.findOne({
      'payment.transactionId': paymentData.tx_ref || paymentData.reference || paymentData.id
    }).populate('customer provider', 'name email');

    if (booking && booking.payment.status !== 'completed') {
      booking.payment.status = 'completed';
      booking.payment.paidAt = new Date();
      
      if (booking.status === 'pending') {
        booking.status = 'confirmed';
      }

      await booking.save();

      // Send notifications
      await Promise.all([
        Notification.createNotification(
          booking.customer._id,
          'payment_success',
          'Payment Successful',
          `Your payment has been processed successfully`,
          { relatedEntity: { type: 'booking', id: booking._id } }
        ),
        Notification.createNotification(
          booking.provider._id,
          'booking_confirmed',
          'New Confirmed Booking',
          `${booking.customer.name} has paid for booking ${booking.bookingNumber}`,
          { relatedEntity: { type: 'booking', id: booking._id }, priority: 'high' }
        )
      ]);

      console.log(`Payment completed for booking: ${booking._id}`);
    }
  } catch (error) {
    console.error('Handle payment completed error:', error);
  }
};

// Keep existing exports (getPaymentHistory, requestRefund)
exports.getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 20, page = 1, status, gateway } = req.query;

    const query = {
      customer: userId,
      'payment.status': { $ne: 'pending' }
    };

    if (status) {
      query['payment.status'] = status;
    }

    if (gateway) {
      query['payment.gateway'] = gateway;
    }

    const skip = (page - 1) * limit;

    const [payments, totalCount] = await Promise.all([
      Booking.find(query)
        .select('bookingNumber serviceType payment pricing createdAt')
        .populate('provider', 'name')
        .sort({ 'payment.paidAt': -1 })
        .limit(parseInt(limit))
        .skip(skip),
      Booking.countDocuments(query)
    ]);

    const formattedPayments = payments.map(booking => ({
      id: booking._id,
      bookingNumber: booking.bookingNumber,
      serviceType: booking.serviceType,
      provider: booking.provider?.name,
      amount: booking.pricing.totalAmount,
      currency: booking.payment.currency || booking.pricing.currency,
      status: booking.payment.status,
      method: booking.payment.method,
      gateway: booking.payment.gateway,
      transactionId: booking.payment.transactionId,
      paidAt: booking.payment.paidAt,
      createdAt: booking.createdAt
    }));

    res.status(200).json({
      success: true,
      data: formattedPayments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });

  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment history',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

exports.requestRefund = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { reason, amount } = req.body;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      _id: bookingId,
      customer: userId,
      'payment.status': 'completed'
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or payment not completed'
      });
    }

    if (booking.payment.refundAmount && booking.payment.refundAmount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Refund already processed for this booking'
      });
    }

    const refundAmount = amount || booking.pricing.totalAmount;

    booking.payment.refundAmount = refundAmount;
    booking.payment.refundReason = reason;
    booking.payment.refundedAt = new Date();
    booking.payment.status = 'refunded';

    await booking.save();

    await User.findByIdAndUpdate(userId, {
      $inc: { totalSpent: -refundAmount }
    });

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
      data: {
        refundAmount,
        refundedAt: booking.payment.refundedAt
      }
    });

  } catch (error) {
    console.error('Request refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process refund',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};