'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, User, Eye, EyeOff, UserCircle, Check, X } from 'lucide-react'
import { authApi } from '@/lib/api'
import Link from 'next/link'
import Image from 'next/image'

interface PasswordRequirement {
  label: string;
  test: (password: string, email?: string) => boolean;
  met: boolean;
}

export default function CreateAccountScreen() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  // Password requirements with real-time validation
  const getPasswordRequirements = (password: string, email: string): PasswordRequirement[] => [
    {
      label: 'At least 8 characters',
      test: (pwd) => pwd.length >= 8,
      met: password.length >= 8
    },
    {
      label: 'Contains lowercase letter',
      test: (pwd) => /[a-z]/.test(pwd),
      met: /[a-z]/.test(password)
    },
    {
      label: 'Contains uppercase letter',
      test: (pwd) => /[A-Z]/.test(pwd),
      met: /[A-Z]/.test(password)
    },
    {
      label: 'Contains number',
      test: (pwd) => /[0-9]/.test(pwd),
      met: /[0-9]/.test(password)
    },
    {
      label: 'Contains special character (!@#$%^&*)',
      test: (pwd) => /[!@#$%^&*]/.test(pwd),
      met: /[!@#$%^&*]/.test(password)
    },
    {
      label: 'No parts of email address',
      test: (pwd, emailAddr) => {
        if (!emailAddr) return true;
        const emailParts = emailAddr.split('@')[0].toLowerCase().split('.');
        const passwordLower = pwd.toLowerCase();
        return !emailParts.some(part => part.length > 2 && passwordLower.includes(part));
      },
      met: email ? (() => {
        const emailParts = email.split('@')[0].toLowerCase().split('.');
        const passwordLower = password.toLowerCase();
        return !emailParts.some(part => part.length > 2 && passwordLower.includes(part));
      })() : true
    }
  ];

  const passwordRequirements = getPasswordRequirements(password, email);
  const allRequirementsMet = passwordRequirements.every(req => req.met);

  const validateName = (name: string) => {
    if (!name.trim()) return 'Name is required'
    if (name.trim().length < 2) return 'Name must be at least 2 characters'
    if (name.trim().length > 50) return 'Name is too long'
    if (!/^[a-zA-Z\s'-]+$/.test(name.trim())) return 'Name can only contain letters, spaces, hyphens, and apostrophes'
    return ''
  }

  const validateEmail = (email: string) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
    if (!emailRegex.test(email)) return 'Invalid email format'
    const disposableDomains = ['tempmail.com', 'mailinator.com', '10minutemail.com', 'guerrillamail.com']
    const domain = email.split('@')[1]?.toLowerCase()
    if (disposableDomains.some(disposable => domain.includes(disposable))) {
      return 'Disposable email addresses are not allowed'
    }
    if (email.length > 254) return 'Email is too long'
    if (email.split('@')[0].length > 64) return 'Local part of email is too long'
    return ''
  }

  const validatePassword = (password: string, email: string) => {
    if (password.length < 8) return 'Password must be at least 8 characters long'
    if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter'
    if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter'
    if (!/[0-9]/.test(password)) return 'Password must contain at least one number'
    if (!/[!@#$%^&*]/.test(password)) return 'Password must contain at least one special character'

    const emailParts = email.split('@')[0].toLowerCase().split('.')
    const passwordLower = password.toLowerCase()
    if (emailParts.some(part => part.length > 2 && passwordLower.includes(part))) {
      return 'Password cannot contain parts of your email address'
    }

    if (password.length > 128) return 'Password is too long'
    if (/(.)\1{3,}/.test(password)) return 'Password cannot contain 4 or more repeated characters'
    if (/[ \t\n]/.test(password)) return 'Password cannot contain spaces or tabs'

    const commonPasswords = ['password', '12345678', 'qwerty', 'abc123']
    if (commonPasswords.some(common => passwordLower.includes(common))) {
      return 'Password is too common'
    }

    return ''
  }

    const validatePhone = (phone: string) => {
    const cleanPhone = phone.replace(/[\s()-]/g, '');
    
    // Must start with + followed by digits only
    if (!/^\+\d+$/.test(cleanPhone)) {
      return 'Phone must start with + followed by country code and number';
    }
    
    // List of valid country codes
    const validCountryCodes = [
      '1', '7', '20', '27', '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46', '47', '48', '49',
      '51', '52', '53', '54', '55', '56', '57', '58', '60', '61', '62', '63', '64', '65', '66', '81', '82', '84', '86',
      '90', '91', '92', '93', '94', '95', '98', '212', '213', '216', '218', '220', '221', '222', '223', '224', '225',
      '226', '227', '228', '229', '230', '231', '232', '233', '234', '235', '236', '237', '238', '239', '240', '241',
      '242', '243', '244', '245', '246', '247', '248', '249', '250', '251', '252', '253', '254', '255', '256', '257',
      '258', '260', '261', '262', '263', '264', '265', '266', '267', '268', '269', '290', '291', '297', '298', '299',
      '350', '351', '352', '353', '354', '355', '356', '357', '358', '359', '370', '371', '372', '373', '374', '375',
      '376', '377', '378', '380', '381', '382', '383', '385', '386', '387', '389', '420', '421', '423', '500', '501',
      '502', '503', '504', '505', '506', '507', '508', '509', '590', '591', '592', '593', '594', '595', '596', '597',
      '598', '599', '670', '672', '673', '674', '675', '676', '677', '678', '679', '680', '681', '682', '683', '684',
      '685', '686', '687', '688', '689', '690', '691', '692'
    ];
    
    const phoneWithoutPlus = cleanPhone.substring(1);
    const sortedCodes = validCountryCodes.sort((a, b) => b.length - a.length);
    
    let matchedCode = null;
    let remainingNumber = '';
    
    for (const code of sortedCodes) {
      if (phoneWithoutPlus.startsWith(code)) {
        matchedCode = code;
        remainingNumber = phoneWithoutPlus.substring(code.length);
        break;
      }
    }
    
    if (!matchedCode) {
      return 'Invalid country code. Please use a valid country code (e.g., +1, +44, +91)';
    }
    
    // Special validation for Russia (+7)
    if (matchedCode === '7') {
      if (remainingNumber.length !== 10 || !remainingNumber.startsWith('9')) {
        return 'Russian numbers must be +7 followed by 10 digits starting with 9 (e.g., +79123456789)';
      }
    } else {
      // For other countries, validate remaining number length
      if (remainingNumber.length < 6 || remainingNumber.length > 11) {
        return 'Invalid phone number length for this country code';
      }
    }
    
    // Final length check
    if (cleanPhone.length < 10 || cleanPhone.length > 16) {
      return 'Phone number must be between 10-16 digits total';
    }
    
    return '';
  };

  const handleSocialLogin = async (provider: string) => {
    try {
      // Redirect to backend social login endpoint
      window.location.href = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/${provider}`
    } catch (error: any) {
      console.error(`${provider} login failed:`, error)
      setError(`Failed to initiate ${provider} login. Please try again.`)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Validate name
    const nameError = validateName(name)
    if (nameError) {
      setError(nameError)
      setLoading(false)
      return
    }

    // Validate email
    const emailError = validateEmail(email)
    if (emailError) {
      setError(emailError)
      setLoading(false)
      return
    }

    // Validate password
    const passwordError = validatePassword(password, email)
    if (passwordError) {
      setError(passwordError)
      setLoading(false)
      return
    }

    // Validate phone
    const phoneError = validatePhone(phone)
    if (phoneError) {
      setError(phoneError)
      setLoading(false)
      return
    }

    try {
      const data = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role: 'user',
      })

      // Check for success status from refactored controller
      if (data.status === 'success') {
        // Store email for OTP verification
        localStorage.setItem('pendingUserEmail', email.trim())
        
        // Only redirect to OTP page on successful registration AND email sending
        router.push('/onboarding/user/confirm')
      } else {
        // Handle unexpected response format (fallback)
        setError(data.message || 'Registration failed. Please try again.')
      }
      
    } catch (err: any) {
      // Display the exact error message from refactored controller
      const errorMessage = err.message || 'Registration failed. Please try again.'
      
      // Handle specific error cases with user-friendly guidance
      if (errorMessage.includes('Failed to send OTP email')) {
        setError('Unable to send verification email. Please check your email address and try again.')
      } else if (errorMessage.includes('Email already registered')) {
        setError('This email is already registered. Please use a different email or sign in instead.')
      } else if (errorMessage.includes('Phone number already registered')) {
        setError('This phone number is already registered. Please use a different number or sign in instead.')
      } else if (errorMessage.includes('All fields are required')) {
        setError('Please fill in all required fields.')
      } else if (errorMessage.includes('Invalid email format')) {
        setError('Please enter a valid email address.')
      } else if (errorMessage.includes('Password must be at least 8 characters')) {
        setError('Password must be at least 8 characters long.')
      } else {
        // Display the exact error from controller
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8 lg:py-16">
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="w-full max-w-6xl">
            
            {/* Desktop Layout */}
            <div className="hidden lg:flex bg-white rounded-3xl shadow-2xl overflow-hidden">
              {/* Left Side - Welcome Content */}
              <div className="flex-1 bg-gradient-to-br from-blue-600 to-blue-800 px-6 py-10 sm:px-10 sm:py-14 flex flex-col items-center text-white relative overflow-hidden">
                <div className="relative z-10">
                  {/* Logo */}
                  <div className="mb-8 w-full flex justify-center">
                    <Image
                      src="/white-logo.png"
                      alt="Lucacify Logo"
                      width={200}
                      height={80}
                      priority
                      unoptimized
                      className="object-contain w-auto h-20 sm:h-24"
                    />
                  </div>
                  
                  <h2 className="text-4xl font-bold mb-6">Welcome to Lucacify</h2>
                  <p className="text-xl text-blue-100 mb-8 leading-relaxed">
                    Join thousands of users who trust us with their Pet needs. Create your account and start your journey today.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-300 rounded-full"></div>
                      <span className="text-blue-100">Secure and reliable platform</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-300 rounded-full"></div>
                      <span className="text-blue-100">24/7 customer support</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 bg-blue-300 rounded-full"></div>
                      <span className="text-blue-100">Easy to use interface</span>
                    </div>
                  </div>
                </div>
                
                {/* Decorative elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full opacity-10 transform translate-x-32 -translate-y-32"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400 rounded-full opacity-10 transform -translate-x-24 translate-y-24"></div>
              </div>

              {/* Right Side - Form */}
              <div className="flex-1 p-12">
                <div className="max-w-md mx-auto">
                  <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
                    Create Account
                  </h1>

                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Name Field */}
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Full Name</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <UserCircle className="h-5 w-5 text-gray-400" />
                        </span>
                        <input
                          required
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="John Doe"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Email Address</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <Mail className="h-5 w-5 text-gray-400" />
                        </span>
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value.trim())}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="example@domain.com"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Phone Number</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <User className="h-5 w-5 text-gray-400" />
                        </span>
                        <input
                          required
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.trim())}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="+1234567890"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Password</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="focus:outline-none"
                            disabled={loading}
                          >
                            {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
                          </button>
                        </span>
                        <input
                          required
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="Enter a strong password"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* ENHANCED: Interactive Password Requirements */}
                    <div className="bg-gray-50 p-4 rounded-xl">
                      <p className="text-sm text-gray-600 font-medium mb-3">Password requirements:</p>
                      <div className="space-y-2">
                        {passwordRequirements.map((requirement, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-200 ${
                              requirement.met 
                                ? 'bg-green-500 text-white' 
                                : 'bg-gray-300 text-gray-500'
                            }`}>
                              {requirement.met ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <X className="w-3 h-3" />
                              )}
                            </div>
                            <span className={`text-xs transition-colors duration-200 ${
                              requirement.met 
                                ? 'text-green-600 font-medium' 
                                : 'text-gray-500'
                            }`}>
                              {requirement.label}
                            </span>
                          </div>
                        ))}
                      </div>
                      
                      {/* Overall Password Strength Indicator */}
                      {password && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-gray-600">Password Strength</span>
                            <span className={`text-xs font-medium ${
                              allRequirementsMet ? 'text-green-600' : 'text-orange-600'
                            }`}>
                              {allRequirementsMet ? 'Strong' : 'Weak'}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-300 ${
                                allRequirementsMet ? 'bg-green-500' : 'bg-orange-400'
                              }`}
                              style={{ 
                                width: `${(passwordRequirements.filter(req => req.met).length / passwordRequirements.length) * 100}%` 
                              }}
                            ></div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Error Display */}
                    {error && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                        <p className="text-red-600 text-sm text-center">{error}</p>
                      </div>
                    )}

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading || !allRequirementsMet}
                      className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Creating account...' : 'Create Account'}
                    </button>

                    {/* Divider */}
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300" />
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-4 bg-white text-gray-500">Or continue with</span>
                      </div>
                    </div>

                    {/* Social Logins */}
                    <div className="flex justify-center space-x-4">
                      <button
                        type="button"
                        className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                        onClick={() => handleSocialLogin('google')}
                      >
                        <img
                          src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                          alt="Google"
                          className="h-5 w-5"
                        />
                      </button>
                      <button
                        type="button"
                        className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                        onClick={() => handleSocialLogin('facebook')}
                      >
                        <img
                          src="https://upload.wikimedia.org/wikipedia/commons/0/05/Facebook_Logo_%282019%29.png"
                          alt="Facebook"
                          className="h-5 w-5"
                        />
                      </button>
                      <button
                        type="button"
                        className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                        onClick={() => handleSocialLogin('apple')}
                      >
                        <img
                          src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg"
                          alt="Apple"
                          className="h-5 w-5"
                        />
                      </button>
                    </div>

                    <p className="text-center text-sm text-gray-600">
                      Already have an account?{' '}
                      <Link href="/auth/login" className="text-blue-600 hover:text-blue-700 font-semibold">
                        Sign in here
                      </Link>
                    </p>
                  </form>
                </div>
              </div>
            </div>

            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="bg-white rounded-3xl shadow-2xl p-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
                  Create Account
                </h1>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Name Field */}
                  <div>
                    <label className="block text-gray-700 text-sm font-semibold mb-2">Full Name</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                        <UserCircle className="h-5 w-5 text-gray-400" />
                      </span>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="John Doe"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-gray-700 text-sm font-semibold mb-2">Email Address</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                        <Mail className="h-5 w-5 text-gray-400" />
                      </span>
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value.trim())}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="example@domain.com"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-gray-700 text-sm font-semibold mb-2">Phone Number</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                        <User className="h-5 w-5 text-gray-400" />
                      </span>
                      <input
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.trim())}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="+1234567890"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-gray-700 text-sm font-semibold mb-2">Password</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="focus:outline-none"
                          disabled={loading}
                        >
                          {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
                        </button>
                      </span>
                      <input
                        required
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                        placeholder="Enter a strong password"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* ENHANCED: Interactive Password Requirements - Mobile */}
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <p className="text-sm text-gray-600 font-medium mb-3">Password requirements:</p>
                    <div className="space-y-2">
                      {passwordRequirements.map((requirement, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <div className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-200 ${
                            requirement.met 
                              ? 'bg-green-500 text-white' 
                              : 'bg-gray-300 text-gray-500'
                          }`}>
                            {requirement.met ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <X className="w-3 h-3" />
                            )}
                          </div>
                          <span className={`text-xs transition-colors duration-200 ${
                            requirement.met 
                              ? 'text-green-600 font-medium' 
                              : 'text-gray-500'
                          }`}>
                            {requirement.label}
                          </span>
                        </div>
                      ))}
                    </div>
                    
                    {/* Overall Password Strength Indicator - Mobile */}
                    {password && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-gray-600">Password Strength</span>
                          <span className={`text-xs font-medium ${
                            allRequirementsMet ? 'text-green-600' : 'text-orange-600'
                          }`}>
                            {allRequirementsMet ? 'Strong' : 'Weak'}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full transition-all duration-300 ${
                              allRequirementsMet ? 'bg-green-500' : 'bg-orange-400'
                            }`}
                            style={{ 
                              width: `${(passwordRequirements.filter(req => req.met).length / passwordRequirements.length) * 100}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Error Display */}
                  {error && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                      <p className="text-red-600 text-sm text-center">{error}</p>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || !allRequirementsMet}
                    className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Creating account...' : 'Create Account'}
                  </button>

                  {/* Divider */}
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300" />
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-4 bg-white text-gray-500">Or continue with</span>
                    </div>
                  </div>

                  {/* Social Logins */}
                  <div className="flex justify-center space-x-4">
                    <button
                      type="button"
                      className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                      onClick={() => handleSocialLogin('google')}
                    >
                      <img
                        src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                        alt="Google"
                        className="h-5 w-5"
                      />
                    </button>
                    <button
                      type="button"
                      className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                      onClick={() => handleSocialLogin('facebook')}
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/0/05/Facebook_Logo_%282019%29.png"
                        alt="Facebook"
                        className="h-5 w-5"
                      />
                    </button>
                    <button
                      type="button"
                      className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                      onClick={() => handleSocialLogin('apple')}
                    >
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg"
                        alt="Apple"
                        className="h-5 w-5"
                      />
                    </button>
                  </div>

                  <p className="text-center text-sm text-gray-600">
                    Already have an account?{' '}
                    <Link href="/auth/login" className="text-blue-600 hover:text-blue-700 font-semibold">
                      Sign in here
                    </Link>
                  </p>
                </form>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}