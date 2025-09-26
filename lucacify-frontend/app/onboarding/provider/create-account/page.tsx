// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\create-account\page.tsx
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  User, Mail, Lock, Eye, EyeOff, Loader, AlertCircle, ChevronLeft, Phone, Check, X, Sparkles, Users, Award
} from 'lucide-react';
import { authApi } from '@/lib/api';

interface FormData {
  email: string;
  phone: string;
  password: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  about: string;
  profilePicture: {
    url: string;
    publicId: string;
    originalName: string;
    size: number;
  } | null;
  services: string[];
  petTypes: string[];
  location: {
    city: string;
    state: string;
    address: string;
  };
  age: {
    day: string;
    month: string;
    year: string;
  };
}

interface PasswordRequirement {
  label: string;
  test: (password: string) => boolean;
  met: boolean;
}

// Validation utilities
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Replace your existing validatePhone function with this updated version
const validatePhone = (phone: string): boolean => {
  const cleanPhone = phone.replace(/[\s()-]/g, '');
  
  // Must start with + followed by digits only
  if (!/^\+\d+$/.test(cleanPhone)) {
    return false;
  }
  
  // List of valid country codes - this will reject +705 since it's not a real country code
  const validCountryCodes = [
    '1',     // US/Canada
    '7',     // Russia/Kazakhstan (but needs proper format)
    '20', '27', // Egypt, South Africa
    '30', '31', '32', '33', '34', '36', '39', '40', '41', '43', '44', '45', '46', '47', '48', '49', // Europe
    '51', '52', '53', '54', '55', '56', '57', '58', // South America
    '60', '61', '62', '63', '64', '65', '66', // Asia Pacific
    '81', '82', '84', '86', '90', '91', '92', '93', '94', '95', '98', // Asia
    '212', '213', '216', '218', '220', '221', '222', '223', '224', '225', '226', '227', '228', '229',
    '230', '231', '232', '233', '234', '235', '236', '237', '238', '239', '240', '241', '242', '243',
    '244', '245', '246', '247', '248', '249', '250', '251', '252', '253', '254', '255', '256', '257',
    '258', '260', '261', '262', '263', '264', '265', '266', '267', '268', '269', '290', '291', '297',
    '298', '299', '350', '351', '352', '353', '354', '355', '356', '357', '358', '359', '370', '371',
    '372', '373', '374', '375', '376', '377', '378', '380', '381', '382', '383', '385', '386', '387',
    '389', '420', '421', '423', '500', '501', '502', '503', '504', '505', '506', '507', '508', '509',
    '590', '591', '592', '593', '594', '595', '596', '597', '598', '599', '670', '672', '673', '674',
    '675', '676', '677', '678', '679', '680', '681', '682', '683', '684', '685', '686', '687', '688',
    '689', '690', '691', '692'
  ];
  
  // Remove the + and check if it starts with a valid country code
  const phoneWithoutPlus = cleanPhone.substring(1);
  
  // Sort by length (longest first) to match longer codes first (e.g., 212 before 21)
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
  
  // If no valid country code found
  if (!matchedCode) {
    return false;
  }
  
  // For Russia (+7), the number after country code should be 10 digits and start with 9
  // +7 9XX XXX XXXX format
  if (matchedCode === '7') {
    return remainingNumber.length === 10 && remainingNumber.startsWith('9');
  }
  
  // For other countries, validate remaining number length (6-11 digits typically)
  if (remainingNumber.length < 6 || remainingNumber.length > 11) {
    return false;
  }
  
  // Final length check
  return cleanPhone.length >= 10 && cleanPhone.length <= 16;
};
const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push('At least 8 characters');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('One lowercase letter');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('One uppercase letter');
  }
  if (!/\d/.test(password)) {
    errors.push('One number');
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>?]/.test(password)) {
    errors.push('One special character');
  }
  
  return { isValid: errors.length === 0, errors };
};

export default function CreateAccountPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>({
    email: '',
    phone: '',
    password: '',
    name: '',
    gender: '',
    dateOfBirth: '',
    about: '',
    profilePicture: null,
    services: [],
    petTypes: [],
    location: {
      city: '',
      state: '',
      address: ''
    },
    age: {
      day: '',
      month: '',
      year: ''
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{
    email?: string;
    phone?: string;
    password?: string[];
    name?: string;
  }>({});

  // Password requirements with real-time validation
  const getPasswordRequirements = (password: string): PasswordRequirement[] => [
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
    }
  ];

  const passwordRequirements = getPasswordRequirements(formData.password || '');
  const allRequirementsMet = passwordRequirements.every(req => req.met);

  const validateField = (name: string, value: string) => {
    const errors = { ...validationErrors };
    
    switch (name) {
      case 'name':
        if (value && value.trim().length < 2) {
          errors.name = 'Name must be at least 2 characters long';
        } else {
          delete errors.name;
        }
        break;
      case 'email':
        if (value && !validateEmail(value)) {
          errors.email = 'Please enter a valid email address';
        } else {
          delete errors.email;
        }
        break;
      case 'phone':
        if (value && !validatePhone(value)) {
          errors.phone = 'Please enter a valid phone number with country code (e.g., +1234567890)';
        } else {
          delete errors.phone;
        }
        break;
      case 'password':
        if (value) {
          const passwordValidation = validatePassword(value);
          if (!passwordValidation.isValid) {
            errors.password = passwordValidation.errors;
          } else {
            delete errors.password;
          }
        }
        break;
    }
    
    setValidationErrors(errors);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFieldChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleChange(e);
    validateField(e.target.name, e.target.value);
  };

  const onSubmit = async () => {
    setLoading(true);
    setError('');
    
    try {
      console.log('Creating account with:', formData);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: 'service_provider'
        })
      });

      const result = await response.json();

      if (!response.ok) {
        // Handle specific error codes from the updated backend
        if (result.code === 'DUPLICATE_DATA') {
          // Show field-specific error messages
          if (result.field === 'email') {
            throw new Error('This email is already registered. Please use a different email or try logging in.');
          } else if (result.field === 'phone') {
            throw new Error('This phone number is already registered. Please use a different phone number.');
          } else if (result.field === 'name') {
            throw new Error('This name is already taken. Please choose a different name.');
          } else {
            throw new Error(result.message || 'This information is already registered by another user.');
          }
        } else if (result.code === 'VALIDATION_ERROR') {
          throw new Error(result.message || 'Please check your information and try again.');
        } else if (response.status === 429) {
          throw new Error('Too many registration attempts. Please wait 15 minutes before trying again.');
        } else if (response.status >= 500) {
          throw new Error('Server error. Please try again in a few minutes.');
        } else {
          throw new Error(result.message || 'Registration failed');
        }
      }

      // Handle successful registration
      if (result.status === 'success' || result.success) {
        console.log('Account created successfully:', result);
        
        // Store data in localStorage for the onboarding flow
        if (typeof window !== 'undefined') {
          localStorage.setItem('providerFormData', JSON.stringify(formData));
          localStorage.setItem('tempEmail', formData.email);
          localStorage.setItem('tempPhone', formData.phone);
          // Handle case where email failed but user was created
          if (result.code === 'EMAIL_FAILED') {
            // Show success message but inform about email issue
            setError(''); // Clear any previous errors
            alert('Account created successfully! However, we couldn\'t send your verification email. You can request a new verification code on the next page.');
            // Mark email as failed for the confirm page
            localStorage.setItem('registrationEmailStatus', 'failed');
          } else {
            // Email sent successfully
            localStorage.setItem('registrationEmailStatus', 'success');
          }
        }

        // Navigate to the next step
        router.push('/onboarding/provider/confirm');
      } else {
        throw new Error(result.message || 'Account creation failed');
      }
      
    } catch (err: any) {
      console.error('Account creation error:', err);
      setError(err.message || 'Failed to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const name = formData.name || '';
    const email = formData.email || '';
    const phone = formData.phone || '';
    const password = formData.password || '';
    
    // Validate all fields
    validateField('name', name);
    validateField('email', email);
    validateField('phone', phone);
    validateField('password', password);
    
    // Check if form is valid
    const hasValidationErrors = 
      !name.trim() ||
      name.trim().length < 2 ||
      !validateEmail(email) || 
      !validatePhone(phone) || 
      !validatePassword(password).isValid ||
      !email.trim() ||
      !phone.trim() ||
      !password.trim();
    
    if (hasValidationErrors) {
      setError('Please fix the validation errors before continuing.');
      return;
    }
    
    // Prevent multiple submissions
    if (loading) {
      return;
    }
    
    onSubmit();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sparkles className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Join Our Community</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Start your journey as a professional pet service provider. Connect with loving pet parents and build your business with us.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Connect with pet parents</span>
            </div>
            <div className="flex items-center space-x-3">
              <Award className="w-5 h-5 text-yellow-300" />
              <span className="text-blue-100">Showcase your services</span>
            </div>
            <div className="flex items-center space-x-3">
              <Sparkles className="w-5 h-5 text-purple-300" />
              <span className="text-blue-100">Grow your business</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between p-6 lg:p-8">
          <button
            className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200"
            onClick={() => router.back()}
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <User className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Account</h1>
              <p className="text-gray-600">Start your journey as a service provider</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Create Your Account</h1>
              <p className="text-gray-600 text-lg">Join our community of service providers</p>
            </div>
            
            {/* Error Message */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
            
            <form onSubmit={handleSubmit}>
              {/* Form Fields */}
              <div className="space-y-6">
                {/* Name Field */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="name"
                      type="text"
                      name="name"
                      value={formData.name || ''}
                      onChange={handleFieldChange}
                      className={`block w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${
                        validationErrors.name ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="Enter your full name"
                      required
                      disabled={loading}
                    />
                  </div>
                  {validationErrors.name && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.name}</p>
                  )}
                </div>

                {/* Email Field */}
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      name="email"
                      value={formData.email || ''}
                      onChange={handleFieldChange}
                      className={`block w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${
                        validationErrors.email ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="email@example.com"
                      required
                      disabled={loading}
                    />
                  </div>
                  {validationErrors.email && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.email}</p>
                  )}
                </div>
                
                {/* Phone Field */}
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Phone className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="phone"
                      type="tel"
                      name="phone"
                      value={formData.phone || ''}
                      onChange={handleFieldChange}
                      className={`block w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${
                        validationErrors.phone ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="+1234567890 (with country code)"
                      required
                      disabled={loading}
                    />
                  </div>
                  {validationErrors.phone && (
                    <p className="mt-1 text-sm text-red-600">{validationErrors.phone}</p>
                  )}
                </div>
                
                {/* Password Field */}
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password || ''}
                      onChange={handleFieldChange}
                      className={`block w-full pl-10 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 ${
                        validationErrors.password ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="Create strong password"
                      required
                      disabled={loading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center focus:outline-none"
                      disabled={loading}
                    >
                      {showPassword ? 
                        <EyeOff className="h-5 w-5 text-gray-400 hover:text-gray-600" /> : 
                        <Eye className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                      }
                    </button>
                  </div>
                </div>

                {/* Password Requirements */}
                <div className="bg-gray-50 p-4 rounded-lg">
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
                  {formData.password && (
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
                
                {/* Submit Button */}
                <button 
                  type="submit"
                  disabled={loading || !allRequirementsMet}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center"
                >
                  {loading ? <Loader className="animate-spin mr-2" size={20} /> : null}
                  {loading ? 'Creating Account...' : 'Create Account'}
                </button>
              </div>
            </form>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 1 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '9%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}