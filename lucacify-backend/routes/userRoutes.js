// routes/userRoutes.js - Enhanced with Complete MongoDB Integration and Additional Features
// At the top of the file, update your imports:
const express = require('express');
const router = express.Router();
const { 
  getUserDashboardData,
  getUserProfile, 
  updateUserProfile,
  uploadProfilePicture,
  getUserNotifications,
  markNotificationRead,
  getUserMessages,
  getUserCart,
  getSidebarMetrics,
  changePassword
} = require('../controllers/userController');

// Import upload middleware directly
const { uploadSingle } = require('../middleware/uploadMiddleware');
const { verifyPhoneOTP, resendPhoneOTP } = require('../controllers/authController');
const { authenticateJWT, optionalAuth } = require('../middleware/authMiddleware');
const { validateUserUpdate, validateNotificationId } = require('../middleware/validationMiddleware');
const { rateLimiter, uploadLimiter } = require('../middleware/rateLimitMiddleware');

// Apply rate limiting to all user routes
router.use(rateLimiter);

// ==================== DASHBOARD & OVERVIEW ROUTES ====================

// Main dashboard endpoint - returns everything needed for dashboard
router.get('/dashboard', authenticateJWT, getUserDashboardData);

// Dashboard metrics for sidebar (lighter endpoint for frequent calls)
router.get('/metrics', authenticateJWT, getSidebarMetrics);

// Quick overview endpoint (minimal data for header/nav)
router.get('/overview', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    
    const user = await User.findById(userId)
      .select('name email avatar role isEmailVerified isPhoneVerified')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        isVerified: user.isEmailVerified && user.isPhoneVerified
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch user overview',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Add this route to get active users
router.get('/active', authenticateJWT, async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const users = await User.find({ 
      role: 'user',
      accountStatus: 'active'
    })
    .select('name email avatar isOnline lastActiveAt createdAt')
    .sort({ lastActiveAt: -1, createdAt: -1 })
    .limit(parseInt(limit))
    .lean();

    const formattedUsers = users.map(user => ({
      id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      isOnline: user.isOnline || false,
      lastActive: user.lastActiveAt || user.createdAt,
      joinedAt: user.createdAt
    }));

    res.json({
      success: true,
      data: formattedUsers
    });
  } catch (error) {
    console.error('Get active users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active users'
    });
  }
});

// Get current user's own profile
router.get('/profile', authenticateJWT, getUserProfile);
// ==================== PROFILE MANAGEMENT ROUTES ====================
// Send phone OTP
router.post('/send-phone-otp', authenticateJWT, resendPhoneOTP);

// Verify phone OTP  
router.post('/verify-phone-otp', authenticateJWT, verifyPhoneOTP);

// Get public profile (for other users to view - limited info)
router.get('/profile/:userId', optionalAuth, async (req, res) => {
  try {
    const { userId } = req.params;
    const User = require('../models/User');
    
    const user = await User.findById(userId)
      .select('name avatar role createdAt displayName')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.displayName || user.name,
        avatar: user.avatar,
        role: user.role,
        memberSince: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update user profile
router.put('/profile', authenticateJWT, validateUserUpdate, updateUserProfile);

// Partial profile update (PATCH for specific fields)
router.patch('/profile', authenticateJWT, updateUserProfile);

// Upload profile picture - FIXED LINE
router.post('/profile/upload-avatar', 
  authenticateJWT, 
  uploadLimiter, 
  uploadSingle('avatar'), // Changed from upload.single('avatar')
  uploadProfilePicture
);

// Remove profile picture
router.delete('/profile/avatar', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    const fs = require('fs');
    const path = require('path');
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Delete old avatar file if it exists
    if (user.avatar && !user.avatar.startsWith('http')) {
      const imagePath = path.join('uploads/profiles', path.basename(user.avatar));
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    
    // Update user to remove avatar
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $unset: { avatar: 1 } },
      { new: true, select: '-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires' }
    );
    
    res.json({
      success: true,
      message: 'Profile picture removed successfully',
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to remove profile picture',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});
// ==================== SECURITY ROUTES ====================
// Change password
router.put('/change-password', authenticateJWT, changePassword);

// ==================== NOTIFICATION ROUTES ====================

// Get user notifications with pagination and filtering
router.get('/notifications', authenticateJWT, getUserNotifications);

// Mark single notification as read
router.put('/notifications/:id/read', authenticateJWT, validateNotificationId, markNotificationRead);

// Mark all notifications as read
router.put('/notifications/read-all', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const Notification = require('../models/Notification');
    
    await Notification.updateMany(
      { userId: userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    
    res.json({
      success: true,
      message: 'All notifications marked as read'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark notifications as read',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Delete notification
router.delete('/notifications/:id', authenticateJWT, validateNotificationId, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const Notification = require('../models/Notification');
    
    const deletedNotification = await Notification.findOneAndDelete({
      _id: id,
      userId: userId
    });
    
    if (!deletedNotification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    res.json({
      success: true,
      message: 'Notification deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete notification',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get notification settings/preferences
router.get('/notifications/settings', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    
    const user = await User.findById(userId)
      .select('notificationPreferences')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      preferences: user.notificationPreferences || {
        email: { marketing: true, updates: true, reminders: true },
        sms: { marketing: false, updates: true, reminders: true },
        push: { marketing: true, updates: true, reminders: true }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notification preferences',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update notification settings/preferences
router.put('/notifications/settings', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { preferences } = req.body;
    const User = require('../models/User');
    
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { notificationPreferences: preferences },
      { new: true, select: 'notificationPreferences' }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      message: 'Notification preferences updated successfully',
      preferences: updatedUser.notificationPreferences
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update notification preferences',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ==================== MESSAGING ROUTES ====================

// Get user messages/conversations
router.get('/messages', authenticateJWT, getUserMessages);

// Get conversation with specific user
router.get('/messages/conversation/:userId', authenticateJWT, async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const page = parseInt(req.query.page) || 1;
    const skip = (page - 1) * limit;
    
    const Message = require('../models/Message');
    
    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, recipientId: userId },
        { senderId: userId, recipientId: currentUserId }
      ]
    })
    .populate('senderId recipientId', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip)
    .lean();
    
    res.json({
      success: true,
      messages: messages.reverse(), // Reverse to show chronological order
      pagination: {
        page,
        limit,
        hasMore: messages.length === limit
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch conversation',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Mark messages as read
router.put('/messages/read', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { messageIds } = req.body;
    const Message = require('../models/Message');
    
    await Message.updateMany(
      { 
        _id: { $in: messageIds }, 
        recipientId: userId,
        isRead: false 
      },
      { isRead: true, readAt: new Date() }
    );
    
    res.json({
      success: true,
      message: 'Messages marked as read'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark messages as read',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ==================== SHOPPING CART ROUTES ====================

// Get user cart
router.get('/cart', authenticateJWT, getUserCart);

// Add item to cart
router.post('/cart/items', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, quantity = 1 } = req.body;
    const Cart = require('../models/Cart');
    
    let cart = await Cart.findOne({ userId });
    
    if (!cart) {
      cart = new Cart({ userId, items: [] });
    }
    
    const existingItemIndex = cart.items.findIndex(
      item => item.productId.toString() === productId
    );
    
    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += quantity;
    } else {
      cart.items.push({ productId, quantity });
    }
    
    await cart.save();
    await cart.populate('items.productId', 'name price imageUrl');
    
    res.json({
      success: true,
      message: 'Item added to cart successfully',
      cart: cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update cart item quantity
router.put('/cart/items/:itemId', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const { quantity } = req.body;
    const Cart = require('../models/Cart');
    
    const cart = await Cart.findOne({ userId });
    
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }
    
    const itemIndex = cart.items.findIndex(item => item._id.toString() === itemId);
    
    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Item not found in cart' });
    }
    
    if (quantity <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = quantity;
    }
    
    await cart.save();
    await cart.populate('items.productId', 'name price imageUrl');
    
    res.json({
      success: true,
      message: 'Cart updated successfully',
      cart: cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update cart',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Remove item from cart
router.delete('/cart/items/:itemId', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemId } = req.params;
    const Cart = require('../models/Cart');
    
    const cart = await Cart.findOne({ userId });
    
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found' });
    }
    
    cart.items = cart.items.filter(item => item._id.toString() !== itemId);
    await cart.save();
    
    res.json({
      success: true,
      message: 'Item removed from cart successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to remove item from cart',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Clear entire cart
router.delete('/cart', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const Cart = require('../models/Cart');
    
    await Cart.findOneAndUpdate(
      { userId },
      { items: [] },
      { new: true }
    );
    
    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ==================== ACCOUNT MANAGEMENT ROUTES ====================

// Get account settings
router.get('/settings', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    
    const user = await User.findById(userId)
      .select('notificationPreferences privacy twoFactorEnabled language timezone')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      settings: {
        notifications: user.notificationPreferences || {},
        privacy: user.privacy || {},
        security: {
          twoFactorEnabled: user.twoFactorEnabled || false
        },
        preferences: {
          language: user.language || 'en',
          timezone: user.timezone || 'UTC'
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Update account settings
router.put('/settings', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { notifications, privacy, preferences } = req.body;
    const User = require('../models/User');
    
    const updateData = {};
    if (notifications) updateData.notificationPreferences = notifications;
    if (privacy) updateData.privacy = privacy;
    if (preferences?.language) updateData.language = preferences.language;
    if (preferences?.timezone) updateData.timezone = preferences.timezone;
    
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, select: 'notificationPreferences privacy language timezone' }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      message: 'Settings updated successfully',
      settings: updatedUser
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Deactivate account
router.put('/deactivate', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { reason } = req.body;
    const User = require('../models/User');
    
    await User.findByIdAndUpdate(userId, {
      accountStatus: 'deactivated',
      deactivatedAt: new Date(),
      deactivationReason: reason
    });
    
    res.json({
      success: true,
      message: 'Account deactivated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to deactivate account',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Change password
router.put('/change-password', authenticateJWT, async (req, res, next) => {
  // Add rate limiting for password changes (more restrictive)
  const rateLimit = require('express-rate-limit');
  const passwordChangeLimit = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3, // limit each IP to 3 password change requests per windowMs
    message: {
      success: false,
      message: 'Too many password change attempts. Please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
  
  passwordChangeLimit(req, res, (err) => {
    if (err) return next(err);
    next();
  });
}, changePassword);

// Request password reset (for logged-in users who forgot their password)
router.post('/request-password-reset', authenticateJWT, async (req, res) => {
  try {
    const User = require('../models/User');
    const { sendEmail } = require('../utils/emailService'); // Adjust path as needed
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Generate reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save();

    // Send password reset email
    const resetUrl = `${process.env.FRONTEND_URL}/auth/reset-password?token=${resetToken}`;
    
    try {
      await sendEmail({
        to: user.email,
        subject: 'Password Reset Request - Lucacify',
        template: 'passwordReset',
        variables: {
          name: user.name,
          resetUrl: resetUrl,
          expiresIn: '30 minutes'
        }
      });

      res.json({
        success: true,
        message: 'Password reset link sent to your email'
      });
    } catch (emailError) {
      // Reset the token if email fails
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      
      throw emailError;
    }
  } catch (error) {
    console.error('Request password reset error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send password reset email',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Get security settings
router.get('/security', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    
    const user = await User.findById(userId)
      .select('isEmailVerified isPhoneVerified lastLogin deviceTokens createdAt')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      security: {
        emailVerified: user.isEmailVerified,
        phoneVerified: user.isPhoneVerified,
        lastLogin: user.lastLogin,
        accountCreated: user.createdAt,
        activeDevices: user.deviceTokens?.length || 0,
        hasPassword: true // Since they're logged in and made this request
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch security settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ==================== UTILITY ROUTES ====================

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ 
    success: true, 
    message: 'User routes are healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Get user activity log
router.get('/activity', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    // This would require an ActivityLog model - placeholder response
    res.json({
      success: true,
      activities: [],
      message: 'Activity logging not implemented yet',
      pagination: { page, limit, total: 0, pages: 0 }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch activity log',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Export user data (GDPR compliance)
router.get('/export', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const User = require('../models/User');
    
    const userData = await User.findById(userId)
      .select('-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires')
      .lean();
    
    if (!userData) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Set headers for file download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="user-data-${userId}.json"`);
    
    res.json({
      exportDate: new Date().toISOString(),
      userData: userData,
      message: 'Complete user data export'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to export user data',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});
// Handle emergency contact updates
router.put('/profile/emergency', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const { emergencyContact, preferences } = req.body;
    const User = require('../models/User');
    
    const updateData = {};
    if (emergencyContact) updateData.emergencyContact = emergencyContact;
    if (preferences) {
      if (preferences.language) updateData.language = preferences.language;
      if (preferences.timezone) updateData.timezone = preferences.timezone;
      if (preferences.currency) updateData.currency = preferences.currency;
    }
    
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, select: 'emergencyContact language timezone currency' }
    );
    
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    res.json({
      success: true,
      message: 'Additional settings updated successfully',
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update additional settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});
module.exports = router;