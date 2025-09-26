// controllers/authController.js - FINAL FIX: Complete restoration of working email config
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const User = require('../models/User');
const { verifyFirebaseToken } = require('../config/firebase');

// Initialize Twilio client
let twilioClient;
try {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  } else {
    console.warn('Twilio credentials missing. SMS functionality disabled.');
  }
} catch (err) {
  console.error('Failed to initialize Twilio client:', err.message);
}

// SMS function for 4-digit phone OTP ONLY
const sendOptimizedSMS = async (phone, otp, messageType = 'verification') => {
  try {
    if (!twilioClient) {
      throw new Error('Twilio not configured');
    }

    const messages = {
      verification: `${otp} is your Lucacify verification code. Expires in 5 min.`,
      resend: `${otp} is your new Lucacify code. Expires in 5 min.`
    };

    const messageBody = messages[messageType] || messages.verification;

    const message = await twilioClient.messages.create({
      body: messageBody,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone,
      smartEncoded: true
    });

    console.log(`SMS sent successfully: ${message.sid}`);
    return { success: true, messageId: message.sid };

  } catch (error) {
    console.error('SMS sending error:', error);
    return { success: false, error: error.message };
  }
};

// Helper function to generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      id: user._id, 
      email: user.email, 
      role: user.role 
    }, 
    process.env.JWT_SECRET, 
    { expiresIn: '24h' }
  );
};

// RESTORED: Exact working email transporter configuration
const { createEmailTransporter } = require('../config/smtp');

// STEP 1: Registration - EXACT working version
exports.registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, role = 'user' } = req.body;
    
    // Validate input
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format.' });
    }
    
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const roleDisplayNames = {
      'user': 'Pet Owner',
      'service_provider': 'Service Provider',
      'veterinary_doctor': 'Veterinary Doctor',
      'admin': 'Administrator'
    };

    // Check for existing users
    const normalizedName = name.trim();
    const normalizedEmail = email.toLowerCase().trim();
    const normalizedPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { phone: normalizedPhone },
        { name: { $regex: new RegExp(`^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
      ]
    });

    if (existingUser) {
      if (existingUser.email === normalizedEmail) {
        return res.status(400).json({ 
          message: 'Email already registered by another user.',
          field: 'email'
        });
      }
      if (existingUser.phone === normalizedPhone) {
        return res.status(400).json({ 
          message: 'Phone number already registered by another user.',
          field: 'phone'
        });
      }
      if (existingUser.name.toLowerCase() === normalizedName.toLowerCase()) {
        return res.status(400).json({ 
          message: 'Name already registered by another user. Please choose a different name.',
          field: 'name'
        });
      }
    }

    // Create user
    const userData = {
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
      role,
      accountStatus: 'pending'
    };

    // Initialize role-specific profile
    if (role === 'service_provider') {
      userData.serviceProviderProfile = {
        displayName: normalizedName,
        about: `Hi! I'm ${normalizedName} and I love taking care of pets.`,
        primaryService: 'Pet care',
        services: ['Pet care'],
        animals: ['Dogs', 'Cats'],
        location: {
          city: 'Unknown',
          state: 'Unknown',
          address: '',
          coordinates: {
            type: 'Point',
            coordinates: [0, 0]
          }
        },
        status: 'under_review'
      };
    }

    const user = new User(userData);
    const otp = user.generateEmailOTP();

    // Save user first
    let savedUser;
    try {
      savedUser = await user.save();
      console.log('User saved successfully:', savedUser._id);
    } catch (saveError) {
      console.error('User save failed:', saveError);
      
      if (saveError.code === 11000) {
        const field = Object.keys(saveError.keyValue)[0];
        let message = 'This information is already registered.';
        if (field === 'email') message = 'Email already registered.';
        else if (field === 'phone') message = 'Phone number already registered.';
        return res.status(400).json({ message });
      }
      
      return res.status(400).json({ message: 'Failed to create account.' });
    }

    // Send EMAIL OTP - UPDATED with Lucacify branding
    try {
      const transporter = createEmailTransporter();
      const roleDisplayName = roleDisplayNames[role] || 'User';
      
      await transporter.sendMail({
        from: `${process.env.EMAIL_FROM_NAME || 'Lucacify Pet World'} <${process.env.EMAIL_USER}>`,
        to: normalizedEmail,
        subject: `Welcome to Lucacify - ${roleDisplayName} Verification`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa;">
            <!-- Header with Logo -->
            <div style="background: #1E40AF; padding: 40px 30px; text-align: center;">
              <img src="https://beta.lucacify.com/center%20logo.png" 
                   alt="Lucacify" 
                   style="max-width: 200px; height: auto;" 
                   onerror="this.style.display='none'" />
            </div>
            
            <!-- Main Content -->
            <div style="padding: 40px 30px; background-color: white;">
              <h2 style="color: #1E40AF; margin-bottom: 20px; text-align: center; font-size: 24px;">
                Welcome ${roleDisplayName}!
              </h2>
              <p style="color: #6B7280; margin-bottom: 30px; line-height: 1.6; text-align: center;">
                Welcome to Lucacify Pet World! Please use the verification code below to complete your registration:
              </p>
              
              <!-- OTP Code Box -->
              <div style="background: linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%); 
                          padding: 30px; border-radius: 12px; text-align: center; margin: 30px 0;">
                <div style="font-size: 36px; font-weight: bold; color: white; letter-spacing: 8px; margin-bottom: 10px;">
                  ${otp}
                </div>
                <p style="color: #E5E7EB; margin: 0; font-size: 14px;">
                  This code expires in 10 minutes
                </p>
              </div>
              
              <!-- Security Note -->
              <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; border-left: 4px solid #1E40AF;">
                <p style="color: #374151; margin: 0; font-size: 14px;">
                  <strong>Security Note:</strong> If you didn't create a Lucacify account, please ignore this email.
                </p>
              </div>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #F9FAFB; padding: 30px; text-align: center; border-top: 1px solid #E5E7EB;">
              <p style="color: #6B7280; margin: 0 0 10px 0; font-size: 14px;">
                Welcome to the Lucacify Pet World community!
              </p>
              <p style="color: #9CA3AF; margin: 0; font-size: 12px;">
                © 2024 Lucacify. All rights reserved.
              </p>
            </div>
          </div>
        `
      });
      
      console.log('OTP email sent successfully');
      
    } catch (emailError) {
      console.error('Email send failed after user creation:', emailError.message);
      
      return res.status(201).json({ 
        status: 'success',
        message: `Account created successfully, but email delivery failed. Please use the resend option.`,
        data: {
          userId: savedUser._id,
          email: savedUser.email,
          name: savedUser.name,
          role: savedUser.role
        },
        code: 'EMAIL_FAILED'
      });
    }
    // Success response
    const roleDisplayName = roleDisplayNames[role] || 'User';
    res.status(201).json({ 
      status: 'success',
      message: `${roleDisplayName} registered successfully. OTP sent to email.`,
      data: {
        userId: savedUser._id,
        email: savedUser.email,
        name: savedUser.name,
        role: savedUser.role
      }
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: errors.join('. ') });
    }
    
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue)[0];
      let message = 'This information is already registered by another user.';
      if (field === 'email') message = 'Email already registered by another user.';
      else if (field === 'phone') message = 'Phone number already registered by another user.';
      return res.status(400).json({ message });
    }
    
    res.status(500).json({ message: 'Server error during registration.' });
  }
};

// STEP 2: Email verification - EXACT working version
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'User not found.' });
    }

    const isValidOTP = user.verifyEmailOTP(otp);
    if (!isValidOTP) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    user.accountStatus = 'active';
    
    // For service providers only, generate and send 4-digit phone OTP after email verification
    if (user.role === 'service_provider' && user.phone && !user.isPhoneVerified) {
      const phoneOtp = user.generatePhoneOTP();
      
      const smsResult = await sendOptimizedSMS(user.phone, phoneOtp, 'verification');
      
      if (!smsResult.success) {
        console.error('Failed to send phone OTP during email verification:', smsResult.error);
      } else {
        console.log('Phone OTP sent successfully during email verification');
      }
    }
    
    await user.save();

    const token = generateToken(user);

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        isProfileComplete: user.isProfileComplete
      },
      message: user.role === 'service_provider' ? 
        'Email verified successfully. Please check your phone for SMS verification code.' : 
        'Email verified successfully.'
    });
    
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: 'Server error during OTP verification.' });
  }
};

// STEP 3: Phone verification
exports.verifyPhoneOTP = async (req, res) => {
  let user = null;
  
  try {
    const { phone, otp } = req.body;
    const userId = req.user.id;
    
    if (!phone || !otp) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number and OTP are required.' 
      });
    }

    user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'User not found.' 
      });
    }

    if (user.phone !== phone) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number does not match your account.' 
      });
    }

    const isValidOTP = user.verifyPhoneOTP(otp);
    if (!isValidOTP) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired verification code.' 
      });
    }

    await user.save();

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Phone number verified successfully. Welcome email will be sent shortly.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        isProfileComplete: user.isProfileComplete
      }
    });
    
  } catch (error) {
    console.error('Phone OTP verification error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during phone verification.' 
    });
  } finally {
    // Schedule welcome email only after successful phone verification for service providers
    if (user && user.role === 'service_provider' && user.isPhoneVerified) {
      try {
        const { scheduleWelcomeEmail } = require('../utils/automatedEmails');
        scheduleWelcomeEmail(user._id, 7);
        console.log(`Welcome email scheduled for user ${user._id}`);
      } catch (emailScheduleError) {
        console.error('Failed to schedule welcome email:', emailScheduleError.message);
      }
    }
  }
};

// Resend phone OTP
exports.resendPhoneOTP = async (req, res) => {
  try {
    const { phone } = req.body;
    const userId = req.user.id;
    
    if (!phone) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number is required.' 
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'User not found.' 
      });
    }

    if (user.phone !== phone) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number does not match your account.' 
      });
    }

    if (user.isPhoneVerified) {
      return res.status(400).json({ 
        success: false,
        message: 'Phone number already verified.' 
      });
    }

    if (user.phoneOTP && user.phoneOTP.expiresAt > new Date()) {
      const timeLeft = Math.ceil((user.phoneOTP.expiresAt - new Date()) / 1000);
      if (timeLeft > 240) {
        return res.status(429).json({ 
          success: false,
          message: `Please wait ${Math.ceil(timeLeft / 60)} more minutes before requesting a new code.` 
        });
      }
    }

    const otp = user.generatePhoneOTP();

    const smsResult = await sendOptimizedSMS(phone, otp, 'resend');
    
    if (!smsResult.success) {
      console.error('Phone OTP SMS failed:', smsResult.error);
      return res.status(500).json({ 
        success: false,
        message: 'Failed to send verification code.' 
      });
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Phone verification code sent successfully.',
      canResendAt: new Date(Date.now() + 4 * 60 * 1000)
    });
    
  } catch (error) {
    console.error('Resend phone OTP error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error.' 
    });
  }
};

// LOGIN
exports.loginUser = async (req, res) => {
  try {
    const { email, password, deviceToken, platform } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.isLocked) {
      const lockTimeLeft = Math.ceil((user.lockUntil - new Date()) / 1000 / 60);
      return res.status(423).json({ 
        message: `Account temporarily locked. Try again in ${lockTimeLeft} minutes.` 
      });
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      await user.incLoginAttempts();
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.loginAttempts && user.loginAttempts > 0) {
      user.loginAttempts = undefined;
      user.lockUntil = undefined;
    }

    if (deviceToken && platform) {
      user.addDeviceToken(deviceToken, platform);
    }

    user.lastLogin = new Date();
    user.lastActiveAt = new Date();
    await user.save();

    const token = generateToken(user);

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        isProfileComplete: user.isProfileComplete,
        avatar: user.avatar
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};

// FIXED: Resend EMAIL OTP - UPDATED with Lucacify branding
exports.resendOTP = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: 'User not found.' });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: 'Email already verified.' });
    }

    // SIMPLIFIED: Remove complex rate limiting that was causing issues
    const otp = user.generateEmailOTP();

    try {
      const transporter = createEmailTransporter();
      
      await transporter.sendMail({
        from: `${process.env.EMAIL_FROM_NAME || 'Lucacify Pet World'} <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Your New Lucacify Verification Code',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa;">
            <!-- Header with Logo -->
            <div style="background: #1E40AF; padding: 40px 30px; text-align: center;">
              <img src="https://beta.lucacify.com/center%20logo.png" 
                   alt="Lucacify" 
                   style="max-width: 200px; height: auto;" 
                   onerror="this.style.display='none'" />
            </div>
            
            <!-- Main Content -->
            <div style="padding: 40px 30px; background-color: white;">
              <h2 style="color: #1E40AF; margin-bottom: 20px; text-align: center; font-size: 24px;">
                New Verification Code
              </h2>
              <p style="color: #6B7280; margin-bottom: 30px; text-align: center;">
                Here's your new verification code:
              </p>
              
              <!-- OTP Code Box -->
              <div style="background: linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%); 
                          padding: 30px; border-radius: 12px; text-align: center; margin: 30px 0;">
                <div style="font-size: 36px; font-weight: bold; color: white; letter-spacing: 8px; margin-bottom: 10px;">
                  ${otp}
                </div>
                <p style="color: #E5E7EB; margin: 0; font-size: 14px;">
                  This code expires in 10 minutes
                </p>
              </div>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #F9FAFB; padding: 30px; text-align: center; border-top: 1px solid #E5E7EB;">
              <p style="color: #9CA3AF; margin: 0; font-size: 12px;">
                © 2024 Lucacify. All rights reserved.
              </p>
            </div>
          </div>
        `
      });
      
      console.log('Resend email sent successfully');
    } catch (emailError) {
      console.error('Resend email failed:', emailError);
      return res.status(500).json({ message: 'Failed to send verification code.' });
    }

    await user.save();

    res.status(200).json({
      message: 'New verification code sent to your email.',
      canResendAt: new Date(Date.now() + 2 * 60 * 1000) // 2 minutes
    });
    
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Other functions remain the same
exports.firebaseLogin = async (req, res) => {
  try {
    const { idToken, deviceToken, platform } = req.body;
    
    if (!idToken) {
      return res.status(400).json({ message: 'Firebase ID token is required.' });
    }

    const firebaseResult = await verifyFirebaseToken(idToken);
    if (!firebaseResult.success) {
      return res.status(401).json({ message: 'Invalid Firebase token.' });
    }

    const { uid, email, emailVerified, name, picture } = firebaseResult;

    let user = await User.findOne({
      $or: [
        { firebaseUid: uid },
        { email: email.toLowerCase() }
      ]
    });

    if (user) {
      if (!user.firebaseUid) {
        user.firebaseUid = uid;
      }
      
      if (!user.isEmailVerified && emailVerified) {
        user.isEmailVerified = true;
        user.accountStatus = 'active';
      }
      
      if (picture && !user.avatar) {
        user.avatar = picture;
      }
    } else {
      user = new User({
        name: name || email.split('@')[0],
        email: email.toLowerCase(),
        firebaseUid: uid,
        isEmailVerified: emailVerified,
        accountStatus: emailVerified ? 'active' : 'pending',
        avatar: picture,
        role: 'user'
      });
    }

    if (deviceToken && platform) {
      user.addDeviceToken(deviceToken, platform);
    }

    user.lastLogin = new Date();
    user.lastActiveAt = new Date();
    await user.save();

    const token = generateToken(user);

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isProfileComplete: user.isProfileComplete,
        avatar: user.avatar
      }
    });
    
  } catch (error) {
    console.error('Firebase login error:', error);
    res.status(500).json({ message: 'Server error during social login.' });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(200).json({ message: 'If the email exists, a reset link has been sent.' });
    }

    if (user.firebaseUid && !user.password) {
      return res.status(400).json({ message: 'Please use social login for this account.' });
    }

    const resetToken = user.generatePasswordResetToken();

    try {
      const transporter = createEmailTransporter();
      const resetUrl = `${process.env.FRONTEND_URL}/auth/reset-password?token=${resetToken}`;
      
      await transporter.sendMail({
        from: `${process.env.EMAIL_FROM_NAME || 'Lucacify Pet World'} <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Reset Your Lucacify Password',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #f8f9fa;">
            <!-- Header with Logo -->
            <div style="background: #1E40AF; padding: 40px 30px; text-align: center;">
              <img src="https://beta.lucacify.com/center%20logo.png" 
                   alt="Lucacify" 
                   style="max-width: 200px; height: auto;" 
                   onerror="this.style.display='none'" />
            </div>
            
            <!-- Main Content -->
            <div style="padding: 40px 30px; background-color: white;">
              <h2 style="color: #1E40AF; margin-bottom: 20px; text-align: center; font-size: 24px;">
                Reset Your Password
              </h2>
              <p style="color: #6B7280; margin-bottom: 30px; text-align: center;">
                Click the button below to reset your password. This link expires in 30 minutes.
              </p>
              
              <!-- Reset Button -->
              <div style="text-align: center; margin: 30px 0;">
                <a href="${resetUrl}" 
                   style="background: linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%); 
                          color: white; padding: 15px 30px; text-decoration: none; 
                          border-radius: 8px; font-weight: bold; display: inline-block;">
                  Reset Password
                </a>
              </div>
              
              <!-- Security Note -->
              <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; border-left: 4px solid #1E40AF;">
                <p style="color: #374151; margin: 0; font-size: 14px;">
                  <strong>Security Note:</strong> If you didn't request a password reset, please ignore this email.
                </p>
              </div>
              
              <!-- Manual Link -->
              <p style="color: #9CA3AF; font-size: 12px; margin-top: 20px; word-break: break-all;">
                Link: ${resetUrl}
              </p>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #F9FAFB; padding: 30px; text-align: center; border-top: 1px solid #E5E7EB;">
              <p style="color: #9CA3AF; margin: 0; font-size: 12px;">
                © 2024 Lucacify. All rights reserved.
              </p>
            </div>
          </div>
        `
      });
    } catch (emailError) {
      console.error('Reset email failed:', emailError);
      return res.status(500).json({ message: 'Failed to send reset email.' });
    }

    await user.save();

    res.status(200).json({ message: 'Password reset link sent to your email.' });
    
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token and new password are required.' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const hashedToken = require('crypto').createHash('sha256').update(token).digest('hex');
    
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token.' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    
    if (user.isLocked) {
      user.loginAttempts = undefined;
      user.lockUntil = undefined;
    }
    
    await user.save();

    res.status(200).json({ message: 'Password reset successfully.' });
    
  } catch (error) {
    console.error('Reset password error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(400).json({ message: 'Invalid reset token.' });
    }
    
    res.status(500).json({ message: 'Server error.' });
  }
};

exports.logout = async (req, res) => {
  try {
    const { deviceToken } = req.body;
    const user = req.user;
    
    if (deviceToken && user) {
      user.deviceTokens = user.deviceTokens.filter(dt => dt.token !== deviceToken);
      await user.save();
    }

    res.status(200).json({ message: 'Logged out successfully.' });
    
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Server error.' });
  }
};