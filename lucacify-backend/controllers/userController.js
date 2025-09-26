// controllers/userController.js - Enhanced for Unified User Model with Cloudinary
const User = require('../models/User');
const Pet = require('../models/Pet');
const Notification = require('../models/Notification');
const Message = require('../models/Message');
const Cart = require('../models/Cart');
const mongoose = require('mongoose');
const { uploadSingle } = require('../middleware/uploadMiddleware');

// Change user password
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: 'Cannot change password for social login accounts. Please contact support.'
      });
    }

    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Validate new password strength
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long'
      });
    }

    const hasLower = /[a-z]/.test(newPassword);
    const hasUpper = /[A-Z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*]/.test(newPassword);
    const noSpaces = !/[ \t\n]/.test(newPassword);
    const noRepeats = !/(.)\1{3,}/.test(newPassword);

    if (!hasLower || !hasUpper || !hasNumber || !hasSpecial || !noSpaces || !noRepeats) {
      return res.status(400).json({
        success: false,
        message: 'New password must contain uppercase, lowercase, number, special character, no spaces, and no 4+ repeated characters'
      });
    }

    const isSamePassword = await user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    user.password = newPassword;
    await user.save();

    console.log(`Password changed for user ${userId} at ${new Date().toISOString()}`);

    res.status(200).json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
};

// Get comprehensive dashboard data for all roles
const getUserDashboardData = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const user = await User.findById(userId)
      .select('-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let dashboardData = {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        location: user.address ? 
          `${user.address.city || ''}, ${user.address.state || ''}`.trim().replace(/^,|,$/, '') || 'Ikeja, Lagos'
          : 'Ikeja, Lagos',
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        isProfileComplete: user.isProfileComplete,
        accountStatus: user.accountStatus
      }
    };

    // Role-specific data
    if (user.role === 'user') {
      // Customer-specific dashboard data
      const pets = await Pet.find({ owner: userId, status: 'active' })
        .select('name type breed gender age weight images isCompleted createdAt healthInfo')
        .sort({ createdAt: -1 })
        .lean();

      const formattedPets = pets.map(pet => {
        let imageUrl = null;
        if (pet.images && pet.images.length > 0) {
          const mainImage = pet.images.find(img => img.isMain) || pet.images[0];
          imageUrl = mainImage.url;
        }

        return {
          id: pet._id,
          name: pet.name || 'Unnamed Pet',
          type: pet.type,
          breed: pet.breed,
          gender: pet.gender,
          age: pet.age,
          weight: pet.weight?.value,
          image_url: imageUrl || `https://placehold.co/40x40/A8D5BA/333333?text=${pet.name?.charAt(0)?.toUpperCase() || 'P'}`,
          created_at: pet.createdAt,
          isCompleted: pet.isCompleted,
          allergies: pet.healthInfo?.allergies || []
        };
      });

      const [notificationCount, messageCount, cart] = await Promise.all([
        Notification.getUnreadCount(userId),
        Message.getUnreadCount(userId),
        Cart.getOrCreateCart(userId)
      ]);

      const counts = {
        notifications: notificationCount,
        chatNotifications: messageCount,
        cartItems: cart.itemCount,
        totalPets: pets.length
      };

      // Add customer-specific data
      dashboardData.pets = formattedPets;
      dashboardData.counts = counts;
      dashboardData.user.notificationCount = counts.notifications;
      dashboardData.user.chatNotifications = counts.chatNotifications;
      dashboardData.user.cartItems = counts.cartItems;
      dashboardData.user.pet = formattedPets.length > 0 ? {
        name: formattedPets[0].name,
        profileImageUrl: formattedPets[0].image_url
      } : {
        name: 'No pet yet',
        profileImageUrl: null
      };

      dashboardData.stats = {
        totalBookings: 0, // Will be populated when booking system is connected
        totalSpent: cart.totals?.total || 0,
        memberSince: user.createdAt,
        lastLogin: user.lastLogin,
        completedPets: pets.filter(pet => pet.isCompleted).length,
        totalPets: pets.length
      };

    } else if (user.role === 'service_provider') {
      // Service provider-specific dashboard data
      const ServiceProvider = require('../models/ServiceProvider');
      const Booking = require('../models/Booking');
      
      // Get ServiceProvider data
      const provider = await ServiceProvider.findOne({ user: userId }).lean();
      
      if (provider) {
        const [totalBookings, pendingBookings, ongoingBookings, completedBookings, todayBookings] = await Promise.all([
          Booking.countDocuments({ provider: userId }),
          Booking.countDocuments({ provider: userId, status: 'pending' }),
          Booking.countDocuments({ provider: userId, status: 'in_progress' }),
          Booking.countDocuments({ provider: userId, status: 'completed' }),
          Booking.countDocuments({ 
            provider: userId,
            scheduledDateTime: {
              $gte: new Date().setHours(0, 0, 0, 0),
              $lt: new Date().setHours(23, 59, 59, 999)
            }
          })
        ]);

        const recentBookings = await Booking.find({ provider: userId })
          .populate('customer', 'name avatar')
          .populate('pet', 'name type')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean();

        const totalEarnings = completedBookings * 50; // Placeholder calculation
        const monthlyEarnings = Math.floor(totalEarnings * 0.3);

        dashboardData.provider = {
          id: provider._id,
          displayName: provider.displayName,
          profileImage: provider.profileImage,
          isVerified: provider.isVerified,
          status: provider.status,
          rating: provider.stats?.rating || 0,
          totalReviews: provider.stats?.reviewsCount || 0,
          verificationCode: provider.verificationCode
        };

        dashboardData.stats = {
          totalBookings,
          pendingBookings,
          ongoingBookings,
          completedBookings,
          todayBookings,
          totalEarnings,
          monthlyEarnings
        };

        dashboardData.recentBookings = recentBookings.map(booking => ({
          id: booking._id,
          customerName: booking.customer?.name,
          customerAvatar: booking.customer?.avatar,
          petName: booking.pet?.name,
          petType: booking.pet?.type,
          service: booking.serviceType,
          status: booking.status,
          scheduledDate: booking.scheduledDateTime,
          amount: booking.totalAmount
        }));

        // Update user data with provider info
        dashboardData.user.avatar = provider.profileImage || user.avatar;
        dashboardData.user.notificationCount = pendingBookings;
      }
    }

    // Update last active time
    await User.findByIdAndUpdate(userId, { lastActiveAt: new Date() });

    res.status(200).json(dashboardData);
  } catch (error) {
    console.error('Dashboard data error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch dashboard data'
    });
  }
};

// Get user profile with role-specific data
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil')
      .lean();
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const formattedUser = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      address: user.address,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      isProfileComplete: user.isProfileComplete,
      accountStatus: user.accountStatus,
      lastLogin: user.lastLogin,
      lastActiveAt: user.lastActiveAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      notificationPreferences: user.notificationPreferences,
      subscription: user.subscription,
      language: user.language,
      timezone: user.timezone,
      currency: user.currency,
      
      // Virtual fields
      displayName: user.name || user.email.split('@')[0],
      age: user.dateOfBirth ? new Date().getFullYear() - new Date(user.dateOfBirth).getFullYear() : null,
      isVerified: user.isEmailVerified && user.isPhoneVerified,
      created_at: user.createdAt
    };

    // Add role-specific data if service provider
    if (user.role === 'service_provider') {
      const ServiceProvider = require('../models/ServiceProvider');
      const provider = await ServiceProvider.findOne({ user: req.user.id }).lean();
      if (provider) {
        formattedUser.serviceProviderInfo = provider;
      }
    }

    res.status(200).json({ success: true, user: formattedUser });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch profile'
    });
  }
};

// Update user profile with global uniqueness validation

// BACKEND FIX: Update userController.js - updateUserProfile function
// Replace the existing updateUserProfile function with this version:

const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = { ...req.body };
    
    // Remove restricted fields - REMOVED 'avatar' from this list
    const restrictedFields = [
      'email', 'password', 'role', 'accountStatus', 'firebaseUid', 
      'createdAt', 'updatedAt', '_id', 'id', 'isEmailVerified', 
      'emailOTP', 'phoneOTP', 'resetPasswordToken', 'resetPasswordExpires',
      'loginAttempts', 'lockUntil'
    ];
    restrictedFields.forEach(field => delete updates[field]);
    
    const currentUser = await User.findById(userId);
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    const allowedUpdates = {};
    
    // ADDED: Handle avatar updates
    if (updates.avatar && typeof updates.avatar === 'string') {
      // Validate that it's a proper URL
      try {
        new URL(updates.avatar);
        allowedUpdates.avatar = updates.avatar;
      } catch (e) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid avatar URL provided' 
        });
      }
    }
    
    // Check name uniqueness globally if changing
    if (updates.name && typeof updates.name === 'string' && updates.name.trim().length > 0) {
      if (currentUser.name !== updates.name.trim()) {
        const existingUser = await User.findOne({ 
          name: { $regex: new RegExp(`^${updates.name.trim()}$`, 'i') }, 
          _id: { $ne: userId } 
        });
        if (existingUser) {
          return res.status(400).json({ 
            success: false, 
            message: 'Name already in use by another user across all roles' 
          });
        }
      }
      allowedUpdates.name = updates.name.trim();
    }
    
    // Check phone uniqueness globally if changing
    if (updates.phone && typeof updates.phone === 'string') {
      if (currentUser.phone !== updates.phone) {
        const existingUser = await User.findOne({ 
          phone: updates.phone, 
          _id: { $ne: userId } 
        });
        if (existingUser) {
          return res.status(400).json({ 
            success: false, 
            message: 'Phone number already in use by another user across all roles' 
          });
        }
        allowedUpdates.phone = updates.phone;
        allowedUpdates.isPhoneVerified = false;
      }
    }
    
    // Other basic field updates
    if (updates.dateOfBirth) allowedUpdates.dateOfBirth = updates.dateOfBirth;
    if (updates.gender && ['male', 'female', 'other', 'prefer_not_to_say'].includes(updates.gender)) {
      allowedUpdates.gender = updates.gender;
    }
    
    // Handle address
    if (updates.address && typeof updates.address === 'object') {
      allowedUpdates.address = {
        ...currentUser.address?.toObject(),
        ...updates.address
      };
    }
    
    // Handle emergency contact
    if (updates.emergencyContact && typeof updates.emergencyContact === 'object') {
      allowedUpdates.emergencyContact = {
        ...currentUser.emergencyContact?.toObject(),
        ...updates.emergencyContact
      };
    }
    
    // Handle preferences
    ['language', 'timezone', 'currency'].forEach(field => {
      if (updates[field]) allowedUpdates[field] = updates[field];
    });
    
    if (updates.notificationPreferences && typeof updates.notificationPreferences === 'object') {
      allowedUpdates.notificationPreferences = {
        email: {
          ...currentUser.notificationPreferences?.email?.toObject(),
          ...updates.notificationPreferences.email
        },
        sms: {
          ...currentUser.notificationPreferences?.sms?.toObject(),
          ...updates.notificationPreferences.sms
        },
        push: {
          ...currentUser.notificationPreferences?.push?.toObject(),
          ...updates.notificationPreferences.push
        }
      };
    }
    
    if (Object.keys(allowedUpdates).length === 0) {
      return res.status(200).json({ 
        success: true, 
        message: 'No changes detected',
        user: {
          ...currentUser.toObject(),
          id: currentUser._id,
          displayName: currentUser.name || currentUser.email.split('@')[0],
          isVerified: currentUser.isEmailVerified && currentUser.isPhoneVerified
        }
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: allowedUpdates },
      { 
        new: true, 
        runValidators: true,
        select: '-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil'
      }
    ).lean();

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // ADDED: If service provider, also update ServiceProvider profileImage
    if (currentUser.role === 'service_provider' && allowedUpdates.avatar) {
      try {
        const ServiceProvider = require('../models/ServiceProvider');
        await ServiceProvider.findOneAndUpdate(
          { user: userId },
          { profileImage: allowedUpdates.avatar }
        );
      } catch (err) {
        console.log('Note: ServiceProvider model not found or update failed, continuing...');
      }
    }

    res.status(200).json({ 
      success: true, 
      message: 'Profile updated successfully',
      user: {
        ...updatedUser,
        id: updatedUser._id,
        displayName: updatedUser.name || updatedUser.email.split('@')[0],
        isVerified: updatedUser.isEmailVerified && updatedUser.isPhoneVerified
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({ 
        success: false, 
        message: firstError.message || 'Invalid data provided'
      });
    }
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      let message = 'This information is already registered by another user.';
      if (field === 'phone') message = 'Phone number already in use by another user';
      if (field === 'name') message = 'Name already in use by another user';
      return res.status(400).json({ success: false, message });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile'
    });
  }
};

// Upload profile picture using Cloudinary
const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const userId = req.user.id;
    const avatarUrl = req.file.url; // Cloudinary URL from middleware
    
    const currentUser = await User.findById(userId);
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Update user avatar
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { avatar: avatarUrl },
      { new: true, select: '-password -emailOTP -phoneOTP -resetPasswordToken -resetPasswordExpires -loginAttempts -lockUntil' }
    );

    // If service provider, also update ServiceProvider profileImage
    if (currentUser.role === 'service_provider') {
      const ServiceProvider = require('../models/ServiceProvider');
      await ServiceProvider.findOneAndUpdate(
        { user: userId },
        { profileImage: avatarUrl }
      );
    }

    res.json({
      success: true,
      message: 'Profile picture updated successfully',
      avatarUrl: avatarUrl,
      user: {
        ...updatedUser.toObject(),
        id: updatedUser._id
      }
    });
  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload profile picture'
    });
  }
};

// Other functions remain similar to original
const getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    const skip = offset || (page - 1) * limit;
    const type = req.query.type;
    const priority = req.query.priority;
    
    const query = { userId };
    if (type) query.type = type;
    if (priority) query.priority = priority;
    
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(query),
      Notification.getUnreadCount(userId)
    ]);
    
    const formattedNotifications = notifications.map(notification => ({
      ...notification,
      id: notification._id,
      user_id: notification.userId,
      seen: notification.isRead,
      created_at: notification.createdAt
    }));

    res.json({
      success: true,
      notifications: formattedNotifications,
      total,
      unread: unreadCount,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications'
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId: userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
    
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    res.json({ 
      success: true, 
      message: 'Notification marked as read',
      notification: {
        ...notification.toObject(),
        id: notification._id,
        seen: notification.isRead
      }
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read'
    });
  }
};

// Get user messages with pagination and user details
const getUserMessages = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 20;
    const offset = parseInt(req.query.offset) || 0;
    const conversationId = req.query.conversationId;
    
    let messages;
    
    if (conversationId) {
      // Get specific conversation
      messages = await Message.find({ conversationId })
        .populate('senderId recipientId', 'name avatar email')
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(offset)
        .lean();
    } else {
      // Get user conversations
      const conversations = await Message.getUserConversations(userId, limit);
      messages = conversations.map(conv => conv.lastMessage);
    }

    // Format messages to match expected structure
    const formattedMessages = messages.map(message => ({
      ...message,
      id: message._id,
      sender_id: message.senderId?._id || message.senderId,
      recipient_id: message.recipientId?._id || message.recipientId,
      sender_name: message.senderId?.name,
      recipient_name: message.recipientId?.name,
      seen: message.isRead,
      created_at: message.createdAt
    }));

    res.json({ 
      success: true, 
      messages: formattedMessages,
      total: formattedMessages.length
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get user cart with item details and totals
const getUserCart = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const cart = await Cart.getOrCreateCart(userId);
    await cart.populate('items.productId', 'name price imageUrl');
    
    // Format cart to match expected structure
    const formattedItems = cart.items.map(item => ({
      ...item.toObject(),
      id: item._id,
      user_id: userId,
      quantity: item.quantity,
      added_at: item.addedAt,
      created_at: item.addedAt,
      product: item.productId
    }));

    const cartData = {
      cartItems: formattedItems,
      totalItems: cart.itemCount,
      total: cart.totals.total,
      items: formattedItems, // For backward compatibility
      subtotal: cart.totals.subtotal,
      tax: cart.totals.tax,
      shipping: cart.totals.shipping,
      discount: cart.totals.discount
    };

    res.json({ success: true, ...cartData });
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cart',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get sidebar metrics for dashboard
const getSidebarMetrics = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [user, notificationCount, messageCount, cart, petCount] = await Promise.all([
      User.findById(userId).select('totalBookings totalSpent').lean(),
      Notification.getUnreadCount(userId),
      Message.getUnreadCount(userId),
      Cart.getOrCreateCart(userId),
      Pet.countDocuments({ owner: userId, status: 'active' })
    ]);
    
    const metrics = {
      totalNotifications: notificationCount,
      unreadMessages: messageCount,
      cartItems: cart.itemCount,
      totalBookings: user?.totalBookings || 0,
      totalSpent: user?.totalSpent || cart.totals.total,
      totalPets: petCount,
      chatNotifications: messageCount,
      notifications: notificationCount
    };

    res.json({ success: true, metrics });
  } catch (error) {
    console.error('Get sidebar metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch metrics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Add device token for push notifications
const addDeviceToken = async (req, res) => {
  try {
    const userId = req.user.id;
    const { token, platform } = req.body;
    
    if (!token || !platform) {
      return res.status(400).json({
        success: false,
        message: 'Device token and platform are required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.addDeviceToken(token, platform);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Device token added successfully'
    });
  } catch (error) {
    console.error('Add device token error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add device token',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Remove device token
const removeDeviceToken = async (req, res) => {
  try {
    const userId = req.user.id;
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Device token is required'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    user.deviceTokens = user.deviceTokens.filter(dt => dt.token !== token);
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Device token removed successfully'
    });
  } catch (error) {
    console.error('Remove device token error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove device token',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get user statistics for dashboard
const getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [user, petStats, notificationStats, messageStats] = await Promise.all([
      User.findById(userId).select('totalBookings totalSpent createdAt lastLogin').lean(),
      Pet.aggregate([
        { $match: { owner: mongoose.Types.ObjectId(userId), status: 'active' } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            completed: { $sum: { $cond: ['$isCompleted', 1, 0] } },
            byType: { $push: '$type' }
          }
        }
      ]),
      Notification.getDashboardStats(userId),
      Message.getMessageStats(userId)
    ]);

    const petData = petStats[0] || { total: 0, completed: 0, byType: [] };
    
    // Count pets by type
    const typeCount = {};
    petData.byType.forEach(type => {
      typeCount[type] = (typeCount[type] || 0) + 1;
    });

    const stats = {
      user: {
        totalBookings: user?.totalBookings || 0,
        totalSpent: user?.totalSpent || 0,
        memberSince: user?.createdAt,
        lastLogin: user?.lastLogin,
        daysSinceJoined: user?.createdAt ? Math.floor((new Date() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24)) : 0
      },
      pets: {
        total: petData.total,
        completed: petData.completed,
        incomplete: petData.total - petData.completed,
        byType: typeCount
      },
      notifications: notificationStats,
      messages: messageStats
    };

    res.status(200).json({ success: true, stats });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user statistics',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

module.exports = {
  getUserDashboardData,
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture: [uploadSingle('avatar'), uploadProfilePicture],
  getUserNotifications,
  markNotificationRead,
  getUserMessages,
  getUserCart,
  getSidebarMetrics,
  addDeviceToken,
  removeDeviceToken,
  getUserStats,
  changePassword
};