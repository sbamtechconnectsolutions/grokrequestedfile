// controllers/walletController.js - Comprehensive Wallet Controller
const Wallet = require('../models/Wallet');  // Capital W
const User = require('../models/User');
const mongoose = require('mongoose');
const crypto = require('crypto');
const WalletTransaction = require('../models/WalletTransaction');
// Payment gateway integrations
const flutterwaveService = require('../services/flutterwaveService');
const paystackService = require('../services/paystackService');

// Initialize or get wallet
const getOrCreateWallet = async (req, res) => {
  try {
    const userId = req.user.id;
    
    let wallet = await Wallet.findOne({ user: userId }).populate('user', 'name email phone');
    
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found. Please set up your wallet first.',
        code: 'WALLET_NOT_FOUND'
      });
    }

    // Get recent transactions
    const recentTransactions = await WalletTransaction.find({ wallet: wallet._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Calculate daily spending
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    const todaysTransactions = await WalletTransaction.aggregate([
      {
        $match: {
          wallet: wallet._id,
          createdAt: { $gte: startOfDay },
          status: 'completed'
        }
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    const dailyStats = {
      spent: todaysTransactions.find(t => t._id === 'debit')?.total || 0,
      received: todaysTransactions.find(t => t._id === 'credit')?.total || 0,
      transactions: todaysTransactions.reduce((sum, t) => sum + t.count, 0)
    };

    res.status(200).json({
      success: true,
      data: {
        wallet: {
          ...wallet.toObject(),
          isLocked: wallet.isCurrentlyLocked
        },
        recentTransactions,
        dailyStats,
        limits: wallet.limits
      }
    });

  } catch (error) {
    console.error('Get wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch wallet data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Setup wallet (first time)
const setupWallet = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pin, confirmPin } = req.body;

    // Validation
    if (!pin || !confirmPin) {
      return res.status(400).json({
        success: false,
        message: 'PIN and confirmation are required'
      });
    }

    if (pin !== confirmPin) {
      return res.status(400).json({
        success: false,
        message: 'PIN confirmation does not match'
      });
    }

    if (!/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({
        success: false,
        message: 'PIN must be 4-6 digits'
      });
    }

    // Check if wallet already exists
    const existingWallet = await Wallet.findOne({ user: userId });
    if (existingWallet) {
      return res.status(400).json({
        success: false,
        message: 'Wallet already exists'
      });
    }

    // Create wallet
    const wallet = new Wallet({
      user: userId,
      pin: pin, // Will be hashed in pre-save middleware
      currency: 'NGN'
    });

    await wallet.save();

    // Add security log
    wallet.addSecurityLog('wallet_created', {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    await wallet.save();

    res.status(201).json({
      success: true,
      message: 'Wallet created successfully',
      data: {
        wallet: {
          id: wallet._id,
          balance: wallet.balance,
          currency: wallet.currency,
          isLocked: false
        }
      }
    });

  } catch (error) {
    console.error('Setup wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create wallet',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Verify PIN
const verifyPin = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json({
        success: false,
        message: 'PIN is required'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    if (wallet.isCurrentlyLocked) {
      const timeLeft = Math.ceil((wallet.lockUntil - new Date()) / 60000);
      return res.status(423).json({
        success: false,
        message: `Wallet is locked. Try again in ${timeLeft} minutes.`,
        lockUntil: wallet.lockUntil
      });
    }

    const isValid = await wallet.validatePin(pin);
    
    if (!isValid) {
      wallet.incrementFailedAttempts();
      await wallet.save();

      if (wallet.failedAttempts >= 5) {
        return res.status(423).json({
          success: false,
          message: 'Too many failed attempts. Wallet is now locked for 30 minutes.',
          lockUntil: wallet.lockUntil
        });
      }

      return res.status(400).json({
        success: false,
        message: `Invalid PIN. ${5 - wallet.failedAttempts} attempts remaining.`,
        attemptsLeft: 5 - wallet.failedAttempts
      });
    }

    // Reset failed attempts on successful verification
    wallet.failedAttempts = 0;
    await wallet.save();

    // Generate temporary token for sensitive operations
    const tempToken = crypto.randomBytes(32).toString('hex');
    // Store in cache/redis with 5 minute expiry (implement caching solution)
    
    res.status(200).json({
      success: true,
      message: 'PIN verified successfully',
      tempToken // Use for subsequent sensitive operations
    });

  } catch (error) {
    console.error('Verify PIN error:', error);
    res.status(500).json({
      success: false,
      message: 'PIN verification failed'
    });
  }
};

// Fund wallet
const fundWallet = async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount, paymentMethod, cardId, saveCard = false } = req.body;

    // Validation
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    if (!paymentMethod || !['card', 'bank_transfer'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment method'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet || wallet.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Wallet not available'
      });
    }

    const user = await User.findById(userId).select('name email phone');

    // Generate transaction reference
    const reference = `FUND_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    let paymentResponse;

    if (paymentMethod === 'card') {
      // Use Flutterwave for card payments
      paymentResponse = await flutterwaveService.initializePayment({
        amount,
        email: user.email,
        phone: user.phone,
        name: user.name,
        reference,
        callback_url: `${process.env.FRONTEND_URL}/dashboard/user/wallet?payment=success`,
        metadata: {
          wallet_id: wallet._id,
          user_id: userId,
          purpose: 'wallet_funding'
        }
      });
    } else if (paymentMethod === 'bank_transfer') {
      // Use Paystack for bank transfers
      paymentResponse = await paystackService.initializeBankTransfer({
        amount,
        email: user.email,
        reference,
        metadata: {
          wallet_id: wallet._id,
          user_id: userId,
          purpose: 'wallet_funding'
        }
      });
    }

    if (!paymentResponse.success) {
      return res.status(400).json({
        success: false,
        message: 'Failed to initialize payment',
        error: paymentResponse.message
      });
    }

    // Create pending transaction
    const transaction = new WalletTransaction({
      wallet: wallet._id,
      user: userId,
      type: 'credit',
      category: 'funding',
      amount,
      currency: wallet.currency,
      balanceBefore: wallet.balance,
      balanceAfter: wallet.balance, // Will be updated on completion
      status: 'pending',
      description: `Wallet funding via ${paymentMethod}`,
      reference,
      gateway: {
        name: paymentMethod === 'card' ? 'flutterwave' : 'paystack',
        reference: paymentResponse.data.reference || paymentResponse.data.tx_ref,
        metadata: paymentResponse.data
      },
      metadata: {
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    });

    await transaction.save();

    res.status(200).json({
      success: true,
      message: 'Payment initialized successfully',
      data: {
        paymentUrl: paymentResponse.data.link || paymentResponse.data.authorization_url,
        reference: transaction.reference,
        gateway: paymentResponse.data
      }
    });

  } catch (error) {
    console.error('Fund wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initialize funding',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Verify payment and update wallet
const verifyPayment = async (req, res) => {
  try {
    const { reference } = req.body;

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'Payment reference is required'
      });
    }

    const transaction = await WalletTransaction.findOne({ reference }).populate('wallet');
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }

    if (transaction.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Transaction already completed'
      });
    }

    let verificationResult;
    
    // Verify with appropriate gateway
    if (transaction.gateway.name === 'flutterwave') {
      verificationResult = await flutterwaveService.verifyPayment(transaction.gateway.reference);
    } else if (transaction.gateway.name === 'paystack') {
      verificationResult = await paystackService.verifyPayment(transaction.gateway.reference);
    }

    if (!verificationResult.success) {
      transaction.status = 'failed';
      await transaction.save();
      
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
        error: verificationResult.message
      });
    }

    // Start database transaction for atomic update
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Update wallet balance
      const wallet = transaction.wallet;
      const newBalance = wallet.balance + transaction.amount;
      
      await Wallet.findByIdAndUpdate(
        wallet._id,
        {
          $inc: { balance: transaction.amount, 'stats.totalFunded': transaction.amount, 'stats.transactionCount': 1 },
          $set: { 'stats.lastFunded': new Date() }
        },
        { session }
      );

      // Update transaction
      await WalletTransaction.findByIdAndUpdate(
        transaction._id,
        {
          status: 'completed',
          balanceAfter: newBalance,
          completedAt: new Date(),
          'gateway.fee': verificationResult.data.fee || 0,
          'gateway.metadata': verificationResult.data
        },
        { session }
      );

      await session.commitTransaction();

      res.status(200).json({
        success: true,
        message: 'Payment verified and wallet updated successfully',
        data: {
          transaction: transaction.reference,
          amount: transaction.amount,
          newBalance: newBalance
        }
      });

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }

  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Withdraw from wallet
const withdrawFromWallet = async (req, res) => {
  try {
    const userId = req.user.id;
    const { amount, bankAccountId, pin } = req.body;

    // Validation
    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid amount'
      });
    }

    if (!bankAccountId) {
      return res.status(400).json({
        success: false,
        message: 'Bank account is required'
      });
    }

    if (!pin) {
      return res.status(400).json({
        success: false,
        message: 'PIN is required for withdrawals'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    // Verify PIN
    if (wallet.isCurrentlyLocked) {
      return res.status(423).json({
        success: false,
        message: 'Wallet is locked'
      });
    }

    const isValidPin = await wallet.validatePin(pin);
    if (!isValidPin) {
      wallet.incrementFailedAttempts();
      await wallet.save();
      
      return res.status(400).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Check if user can transact
    if (!wallet.canTransact(amount)) {
      return res.status(400).json({
        success: false,
        message: 'Transaction not allowed. Check your balance and limits.'
      });
    }

    // Find bank account
    const bankAccount = wallet.bankAccounts.id(bankAccountId);
    if (!bankAccount) {
      return res.status(404).json({
        success: false,
        message: 'Bank account not found'
      });
    }

    if (!bankAccount.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'Bank account is not verified'
      });
    }

    // Generate transaction reference
    const reference = `WITHDRAW_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Start database transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Create withdrawal transaction
      const transaction = new WalletTransaction({
        wallet: wallet._id,
        user: userId,
        type: 'debit',
        category: 'withdrawal',
        amount,
        currency: wallet.currency,
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance - amount,
        status: 'pending',
        description: `Withdrawal to ${bankAccount.bankName} (${bankAccount.accountNumber})`,
        reference,
        bankTransfer: {
          bankName: bankAccount.bankName,
          accountNumber: bankAccount.accountNumber,
          accountName: bankAccount.accountName
        },
        metadata: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        }
      });

      // Update wallet balance immediately
      await Wallet.findByIdAndUpdate(
        wallet._id,
        {
          $inc: { balance: -amount, 'stats.totalWithdrawn': amount, 'stats.transactionCount': 1 },
          $set: { 'stats.lastWithdrawn': new Date() }
        },
        { session }
      );

      await transaction.save({ session });
      
      // Initiate bank transfer via payment gateway
      const transferResponse = await paystackService.initiateTransfer({
        amount,
        account_number: bankAccount.accountNumber,
        bank_code: bankAccount.bankCode,
        account_name: bankAccount.accountName,
        reference,
        metadata: {
          wallet_id: wallet._id,
          user_id: userId,
          transaction_id: transaction._id
        }
      });

      if (transferResponse.success) {
        // Update transaction with transfer details
        await WalletTransaction.findByIdAndUpdate(
          transaction._id,
          {
            'gateway.name': 'paystack',
            'gateway.reference': transferResponse.data.transfer_code,
            'gateway.metadata': transferResponse.data,
            'bankTransfer.transferCode': transferResponse.data.transfer_code
          },
          { session }
        );

        await session.commitTransaction();

        res.status(200).json({
          success: true,
          message: 'Withdrawal initiated successfully',
          data: {
            reference: transaction.reference,
            amount,
            bankAccount: {
              name: bankAccount.bankName,
              accountNumber: bankAccount.accountNumber
            },
            estimatedTime: '1-2 business days'
          }
        });
      } else {
        await session.abortTransaction();
        
        return res.status(400).json({
          success: false,
          message: 'Failed to initiate bank transfer',
          error: transferResponse.message
        });
      }

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }

  } catch (error) {
    console.error('Withdraw from wallet error:', error);
    res.status(500).json({
      success: false,
      message: 'Withdrawal failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Pay for service using wallet
const payForService = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bookingId, amount, pin } = req.body;

    if (!bookingId || !amount || !pin) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID, amount, and PIN are required'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet || !wallet.canTransact(amount)) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance or transaction not allowed'
      });
    }

    // Verify PIN
    const isValidPin = await wallet.validatePin(pin);
    if (!isValidPin) {
      wallet.incrementFailedAttempts();
      await wallet.save();
      return res.status(400).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Start database transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reference = `SERVICE_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create transaction
      const transaction = new WalletTransaction({
        wallet: wallet._id,
        user: userId,
        type: 'debit',
        category: 'service_payment',
        amount,
        currency: wallet.currency,
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance - amount,
        status: 'completed',
        description: `Payment for service booking`,
        reference,
        relatedTo: { type: 'booking', id: bookingId },
        metadata: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        },
        completedAt: new Date()
      });

      // Update wallet
      await Wallet.findByIdAndUpdate(
        wallet._id,
        {
          $inc: { balance: -amount, 'stats.totalSpent': amount, 'stats.transactionCount': 1 },
          $set: { 'stats.lastSpent': new Date() }
        },
        { session }
      );

      await transaction.save({ session });
      await session.commitTransaction();

      res.status(200).json({
        success: true,
        message: 'Payment successful',
        data: {
          reference: transaction.reference,
          amount,
          newBalance: wallet.balance - amount
        }
      });

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }

  } catch (error) {
    console.error('Pay for service error:', error);
    res.status(500).json({
      success: false,
      message: 'Service payment failed'
    });
  }
};

// Pay for products using wallet
const payForProducts = async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderId, amount, pin } = req.body;

    if (!orderId || !amount || !pin) {
      return res.status(400).json({
        success: false,
        message: 'Order ID, amount, and PIN are required'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet || !wallet.canTransact(amount)) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance or transaction not allowed'
      });
    }

    // Verify PIN
    const isValidPin = await wallet.validatePin(pin);
    if (!isValidPin) {
      wallet.incrementFailedAttempts();
      await wallet.save();
      return res.status(400).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Start database transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const reference = `PRODUCT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create transaction
      const transaction = new WalletTransaction({
        wallet: wallet._id,
        user: userId,
        type: 'debit',
        category: 'product_payment',
        amount,
        currency: wallet.currency,
        balanceBefore: wallet.balance,
        balanceAfter: wallet.balance - amount,
        status: 'completed',
        description: `Payment for product order`,
        reference,
        relatedTo: { type: 'order', id: orderId },
        metadata: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        },
        completedAt: new Date()
      });

      // Update wallet
      await Wallet.findByIdAndUpdate(
        wallet._id,
        {
          $inc: { balance: -amount, 'stats.totalSpent': amount, 'stats.transactionCount': 1 },
          $set: { 'stats.lastSpent': new Date() }
        },
        { session }
      );

      await transaction.save({ session });
      await session.commitTransaction();

      res.status(200).json({
        success: true,
        message: 'Payment successful',
        data: {
          reference: transaction.reference,
          amount,
          newBalance: wallet.balance - amount
        }
      });

    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }

  } catch (error) {
    console.error('Pay for products error:', error);
    res.status(500).json({
      success: false,
      message: 'Product payment failed'
    });
  }
};

// Get transaction history
const getTransactionHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      page = 1,
      limit = 20,
      type,
      category,
      status,
      startDate,
      endDate,
      search
    } = req.query;

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    // Build query
    const query = { wallet: wallet._id };
    
    if (type) query.type = type;
    if (category) query.category = category;
    if (status) query.status = status;
    
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    if (search) {
      query.description = { $regex: search, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [transactions, total] = await Promise.all([
      WalletTransaction.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      WalletTransaction.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Get transaction history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction history'
    });
  }
};

// Add bank account
const addBankAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { bankName, accountNumber, accountName, bankCode, isDefault = false } = req.body;

    if (!bankName || !accountNumber || !accountName || !bankCode) {
      return res.status(400).json({
        success: false,
        message: 'All bank account details are required'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    // Check if account already exists
    const existingAccount = wallet.bankAccounts.find(
      acc => acc.accountNumber === accountNumber && acc.bankCode === bankCode
    );

    if (existingAccount) {
      return res.status(400).json({
        success: false,
        message: 'Bank account already exists'
      });
    }

    // Verify account with payment gateway
    const verificationResult = await paystackService.verifyBankAccount({
      account_number: accountNumber,
      bank_code: bankCode
    });

    if (!verificationResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Failed to verify bank account'
      });
    }

    // Add bank account
    wallet.addBankAccount({
      bankName,
      accountNumber,
      accountName: verificationResult.data.account_name || accountName,
      bankCode,
      isDefault,
      isVerified: true
    });

    wallet.addSecurityLog('account_added', {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    await wallet.save();

    res.status(201).json({
      success: true,
      message: 'Bank account added successfully',
      data: {
        account: wallet.bankAccounts[wallet.bankAccounts.length - 1]
      }
    });

  } catch (error) {
    console.error('Add bank account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add bank account'
    });
  }
};

// Remove bank account
const removeBankAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { accountId, pin } = req.body;

    if (!accountId || !pin) {
      return res.status(400).json({
        success: false,
        message: 'Account ID and PIN are required'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    // Verify PIN
    const isValidPin = await wallet.validatePin(pin);
    if (!isValidPin) {
      return res.status(400).json({
        success: false,
        message: 'Invalid PIN'
      });
    }

    // Remove account
    const account = wallet.bankAccounts.id(accountId);
    if (!account) {
      return res.status(404).json({
        success: false,
        message: 'Bank account not found'
      });
    }

    wallet.bankAccounts.pull(accountId);
    await wallet.save();

    res.status(200).json({
      success: true,
      message: 'Bank account removed successfully'
    });

  } catch (error) {
    console.error('Remove bank account error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove bank account'
    });
  }
};

// Change PIN
const changePin = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPin, newPin, confirmPin } = req.body;

    if (!currentPin || !newPin || !confirmPin) {
      return res.status(400).json({
        success: false,
        message: 'All PIN fields are required'
      });
    }

    if (newPin !== confirmPin) {
      return res.status(400).json({
        success: false,
        message: 'New PIN confirmation does not match'
      });
    }

    if (!/^\d{4,6}$/.test(newPin)) {
      return res.status(400).json({
        success: false,
        message: 'PIN must be 4-6 digits'
      });
    }

    if (currentPin === newPin) {
      return res.status(400).json({
        success: false,
        message: 'New PIN must be different from current PIN'
      });
    }

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    // Verify current PIN
    const isValidPin = await wallet.validatePin(currentPin);
    if (!isValidPin) {
      return res.status(400).json({
        success: false,
        message: 'Current PIN is incorrect'
      });
    }

    // Change PIN
    await wallet.changePin(newPin);
    wallet.addSecurityLog('pin_change', {
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    await wallet.save();

    res.status(200).json({
      success: true,
      message: 'PIN changed successfully'
    });

  } catch (error) {
    console.error('Change PIN error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change PIN'
    });
  }
};

// Get wallet analytics
const getWalletAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const { period = '30' } = req.query; // days

    const wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Get spending by category
    const spendingByCategory = await WalletTransaction.aggregate([
      {
        $match: {
          wallet: wallet._id,
          type: 'debit',
          status: 'completed',
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { total: -1 }
      }
    ]);

    // Get daily spending trend
    const dailySpending = await WalletTransaction.aggregate([
      {
        $match: {
          wallet: wallet._id,
          type: 'debit',
          status: 'completed',
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' }
          },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);

    // Calculate insights
    const totalSpent = spendingByCategory.reduce((sum, cat) => sum + cat.total, 0);
    const totalTransactions = spendingByCategory.reduce((sum, cat) => sum + cat.count, 0);
    const averageTransaction = totalTransactions > 0 ? totalSpent / totalTransactions : 0;

    res.status(200).json({
      success: true,
      data: {
        summary: {
          currentBalance: wallet.balance,
          totalSpent,
          totalTransactions,
          averageTransaction: Math.round(averageTransaction),
          period: parseInt(period)
        },
        spendingByCategory,
        dailySpending,
        insights: {
          topCategory: spendingByCategory[0]?.category || 'none',
          mostActiveDay: dailySpending.reduce((max, day) => 
            day.count > (max.count || 0) ? day : max, {}
          )
        }
      }
    });

  } catch (error) {
    console.error('Get wallet analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics'
    });
  }
};

module.exports = {
  getOrCreateWallet,
  setupWallet,
  verifyPin,
  fundWallet,
  verifyPayment,
  withdrawFromWallet,
  payForService,
  payForProducts,
  getTransactionHistory,
  addBankAccount,
  removeBankAccount,
  changePin,
  getWalletAnalytics
};