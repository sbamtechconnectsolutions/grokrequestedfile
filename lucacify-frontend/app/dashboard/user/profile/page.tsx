//C:\LUCACIFY PROJECT\lucacify-frontend\app\dashboard\user\profile\page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  User, 
  Mail, 
  Phone, 
  Home,
  Calendar, 
  Shield, 
  Edit2, 
  Camera,
  Heart,
  PawPrint,
  Clock,
  CheckCircle,
  XCircle,
  Loader,
  ArrowLeft,
  Smartphone,
  AlertCircle,
  Send
} from 'lucide-react';
import SettingsModal from '@/components/modals/SettingsModal';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string | null;
  role: string;
  dateOfBirth: string;
  gender: string;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isProfileComplete: boolean;
  accountStatus: string;
  lastLogin: string;
  createdAt: string;
  totalBookings: number;
  totalSpent: number;
  // Additional fields from backend
  lastActiveAt: string;
  updatedAt: string;
  notificationPreferences: any;
  subscription: any;
  language: string;
  timezone: string;
  currency: string;
  displayName: string;
  age: number | null;
  isVerified: boolean;
  created_at: string;
}

interface Pet {
  id: string;
  name: string;
  type: string;
  breed: string;
  gender: string;
  age: { years: number; months: number };
  image_url: string;
  isCompleted: boolean;
}

// Profile completion tracker component
const ProfileCompletionTracker = ({ 
  profile, 
  onViewMissing 
}: { 
  profile: UserProfile | null; 
  onViewMissing: () => void; 
}) => {
  const calculateCompletion = (profile: UserProfile | null): number => {
    if (!profile) return 0;
    
    let completed = 0;
    const totalFields = 12; // Total number of profile fields we're tracking
    
    if (profile.name?.trim()) completed++;
    if (profile.email?.trim()) completed++;
    if (profile.phone?.trim()) completed++;
    if (profile.dateOfBirth) completed++;
    if (profile.gender) completed++;
    if (profile.avatar) completed++;
    if (profile.address?.street?.trim()) completed++;
    if (profile.address?.city?.trim()) completed++;
    if (profile.address?.state?.trim()) completed++;
    if (profile.isEmailVerified) completed++;
    if (profile.isPhoneVerified) completed++;
    if (profile.accountStatus === 'active') completed++;
    
    return Math.round((completed / totalFields) * 100);
  };

  const percentage = calculateCompletion(profile);
  const circumference = 2 * Math.PI * 20; // radius = 20
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg border">
      <div className="relative w-12 h-12">
        <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 44 44">
          {/* Background circle */}
          <circle
            cx="22"
            cy="22"
            r="20"
            stroke="#e5e7eb"
            strokeWidth="3"
            fill="none"
          />
          {/* Progress circle */}
          <circle
            cx="22"
            cy="22"
            r="20"
            stroke="#10b981"
            strokeWidth="3"
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-300 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-bold text-gray-700">{percentage}%</span>
        </div>
      </div>
      
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-900">Profile Complete</span>
          <button
            onClick={onViewMissing}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            View Missing →
          </button>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
          <div 
            className="bg-green-500 h-2 rounded-full transition-all duration-300 ease-out" 
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};

// Phone verification modal component
const PhoneVerificationModal = ({ 
  isOpen, 
  onClose, 
  userPhone, 
  onSuccess 
}: {
  isOpen: boolean;
  onClose: () => void;
  userPhone: string;
  onSuccess: () => void;
}) => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState(userPhone || '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sendOTP = async () => {
    if (!phone.trim()) {
      setError('Please enter a valid phone number');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const response = await fetch(`${apiUrl}/api/auth/resend-phone-otp`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone }),
      });

      const data = await response.json();
      
      if (data.success) {
        setStep('otp');
      } else {
        throw new Error(data.message || 'Failed to send OTP');
      }
    } catch (err: any) {
      console.error('Send OTP error:', err);
      setError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    if (!otp.trim() || otp.length !== 4) {
      setError('Please enter the 4-digit code');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const response = await fetch(`${apiUrl}/api/auth/verify-phone-otp`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phone, otp }),
      });

      const data = await response.json();
      
      if (data.success) {
        onSuccess();
        onClose();
      } else {
        throw new Error(data.message || 'Invalid verification code');
      }
    } catch (err: any) {
      console.error('Verify OTP error:', err);
      setError(err.message || 'Invalid verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">
            {step === 'phone' ? 'Verify Phone Number' : 'Enter Verification Code'}
          </h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-full"
            disabled={loading}
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {step === 'phone' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="+234 xxx xxx xxxx"
                disabled={loading}
              />
              <p className="text-xs text-gray-500 mt-1">
                We'll send a 4-digit verification code to this number
              </p>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                onClick={sendOTP}
                disabled={loading || !phone.trim()}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <Loader className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{loading ? 'Sending...' : 'Send Code'}</span>
              </button>
            </div>
          </div>
        )}

        {step === 'otp' && (
          <div className="space-y-4">
            <div className="text-center">
              <Smartphone className="h-12 w-12 text-blue-600 mx-auto mb-3" />
              <p className="text-sm text-gray-600">
                Enter the 4-digit code sent to
              </p>
              <p className="font-medium text-gray-900">{phone}</p>
            </div>
            
            <div>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="w-full px-4 py-3 text-center text-2xl font-mono border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent tracking-widest"
                placeholder="0000"
                maxLength={4}
                disabled={loading}
              />
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setStep('phone')}
                className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                disabled={loading}
              >
                Back
              </button>
              <button
                onClick={verifyOTP}
                disabled={loading || otp.length !== 4}
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <Loader className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4" />
                )}
                <span>{loading ? 'Verifying...' : 'Verify'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Profile completion modal component
const ProfileCompletionModal = ({ 
  isOpen, 
  onClose, 
  profile, 
  onGoToComplete 
}: {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  onGoToComplete: () => void;
}) => {
  const getMissingFields = (profile: UserProfile | null) => {
    if (!profile) return [];
    
    const missing = [];
    
    if (!profile.name?.trim()) missing.push({ field: 'Full Name', description: 'Add your full name' });
    if (!profile.dateOfBirth) missing.push({ field: 'Date of Birth', description: 'Add your date of birth' });
    if (!profile.gender) missing.push({ field: 'Gender', description: 'Specify your gender' });
    if (!profile.avatar) missing.push({ field: 'Profile Picture', description: 'Upload a profile picture' });
    if (!profile.address?.street?.trim()) missing.push({ field: 'Street Address', description: 'Add your street address' });
    if (!profile.address?.city?.trim()) missing.push({ field: 'City', description: 'Add your city' });
    if (!profile.address?.state?.trim()) missing.push({ field: 'State', description: 'Add your state' });
    if (!profile.isPhoneVerified) missing.push({ field: 'Phone Verification', description: 'Verify your phone number' });
    
    return missing;
  };

  if (!isOpen) return null;

  const missingFields = getMissingFields(profile);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Complete Your Profile</h3>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-full"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-6">
          <ProfileCompletionTracker profile={profile} onViewMissing={() => {}} />
        </div>

        <div className="space-y-4 mb-6">
          <h4 className="font-medium text-gray-800">Missing Information:</h4>
          {missingFields.map((item, index) => (
            <div key={index} className="flex items-center space-x-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0" />
              <div>
                <p className="font-medium text-gray-900">{item.field}</p>
                <p className="text-sm text-gray-600">{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex space-x-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Later
          </button>
          <button
            onClick={onGoToComplete}
            className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Complete Profile
          </button>
        </div>
      </div>
    </div>
  );
};

export default function UserProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userPets, setUserPets] = useState<Pet[]>([]);
  
  // Modal states
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isPhoneVerificationOpen, setIsPhoneVerificationOpen] = useState(false);
  const [isProfileCompletionOpen, setIsProfileCompletionOpen] = useState(false);

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('lucacify-token');

        if (!token) {
          router.push('/auth/login');
          return;
        }

        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;

        console.log('Making profile request to:', `${apiUrl}/api/user/profile`);

        const profileResponse = await fetch(`${apiUrl}/api/user/profile`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        console.log('Profile response status:', profileResponse.status);

        if (!profileResponse.ok) {
          const errorData = await profileResponse.text();
          console.error('Profile fetch error response:', errorData);
          throw new Error(
            `HTTP ${profileResponse.status}: Failed to fetch profile`
          );
        }

        const profileData = await profileResponse.json();
        console.log('Profile data received:', profileData);

        if (!profileData.success || !profileData.user) {
          throw new Error(
            profileData.message || 'Invalid profile response format'
          );
        }

        setUserProfile(profileData.user);
      } catch (err: unknown) {
        if (err instanceof Error) {
          console.error('Profile fetch error:', err.message);
          setError(`Failed to load profile: ${err.message}`);
        } else {
          console.error('Profile fetch unknown error:', err);
          setError('Failed to load profile due to an unknown error');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [router]);


  // Safe helper functions - FIXED: Use actual data instead of hardcoded fallbacks
  const safeToLocaleString = (value: any): string => {
    if (value === null || value === undefined || isNaN(Number(value))) {
      return '0';
    }
    return Number(value).toLocaleString();
  };

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'Not specified';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const calculateAge = (dateString: string | null | undefined): number | null => {
    if (!dateString) return null;
    try {
      const today = new Date();
      const birthDate = new Date(dateString);
      const age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        return age - 1;
      }
      return age;
    } catch {
      return null;
    }
  };

  // Handle phone verification success
  const handlePhoneVerificationSuccess = () => {
    if (userProfile) {
      setUserProfile({
        ...userProfile,
        isPhoneVerified: true
      });
    }
  };

  // Handle settings modal update
  const handleUserDataUpdate = (updatedData: any) => {
    if (userProfile) {
      setUserProfile({
        ...userProfile,
        name: updatedData.name || userProfile.name,
        avatar: updatedData.avatar || userProfile.avatar,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !userProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.back()}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
            </div>
            <button
              onClick={() => router.push('/dashboard/user')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Profile Summary Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="text-center">
                <div className="relative mb-4">
                  <img
                    src={userProfile.avatar || `https://placehold.co/120x120/A8D5BA/333333?text=${userProfile.name?.charAt(0)?.toUpperCase() || 'U'}`}
                    alt={userProfile.name || 'User'}
                    className="h-24 w-24 rounded-full object-cover mx-auto border-4 border-white shadow-lg"
                    onError={(e) => {
                      e.currentTarget.src = `https://placehold.co/120x120/A8D5BA/333333?text=${userProfile.name?.charAt(0)?.toUpperCase() || 'U'}`;
                    }}
                  />
                  <div className="absolute bottom-0 right-1/2 translate-x-1/2 translate-y-2">
                    <div className={`w-6 h-6 rounded-full border-2 border-white ${userProfile.accountStatus === 'active' ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                  </div>
                </div>
                
                <h2 className="text-xl font-bold text-gray-900 mb-1">{userProfile.name || 'Unknown User'}</h2>
                <p className="text-gray-500 mb-4 capitalize">{userProfile.role?.replace('_', ' ') || 'User'}</p>
                
                {/* Verification Status with Action Buttons */}
                <div className="space-y-2 mb-6">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Email Verified</span>
                    {userProfile.isEmailVerified ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Phone Verified</span>
                    <div className="flex items-center space-x-2">
                      {userProfile.isPhoneVerified ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-500" />
                          <button
                            onClick={() => setIsPhoneVerificationOpen(true)}
                            className="text-xs bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600"
                          >
                            Verify
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Profile Complete</span>
                    {userProfile.isProfileComplete ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                </div>

                {/* Profile Completion Tracker */}
                <div className="mb-6">
                  <ProfileCompletionTracker 
                    profile={userProfile} 
                    onViewMissing={() => setIsProfileCompletionOpen(true)} 
                  />
                </div>

                {/* Stats - FIXED: Use actual backend data */}
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">{safeToLocaleString(userProfile.totalBookings || 0)}</div>
                    <div className="text-xs text-gray-500">Total Bookings</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">₦{safeToLocaleString(userProfile.totalSpent || 0)}</div>
                    <div className="text-xs text-gray-500">Total Spent</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Details */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Personal Information */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
                <button 
                  onClick={() => setIsSettingsModalOpen(true)}
                  className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                >
                  <Edit2 className="h-4 w-4" />
                  <span>Edit</span>
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Full Name</p>
                    <p className="font-medium text-gray-900">{userProfile.name || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Mail className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Email Address</p>
                    <p className="font-medium text-gray-900">{userProfile.email || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                    <Phone className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Phone Number</p>
                    <p className="font-medium text-gray-900">{userProfile.phone || 'Not provided'}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                    <Calendar className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Date of Birth</p>
                    <p className="font-medium text-gray-900">
                      {userProfile.dateOfBirth ? (
                        <>
                          {formatDate(userProfile.dateOfBirth)}
                          {calculateAge(userProfile.dateOfBirth) && (
                            <span className="text-sm text-gray-500 ml-2">
                              ({calculateAge(userProfile.dateOfBirth)} years old)
                            </span>
                          )}
                        </>
                      ) : (
                        'Not provided'
                      )}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center">
                    <User className="h-5 w-5 text-pink-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Gender</p>
                    <p className="font-medium text-gray-900 capitalize">
                      {userProfile.gender ? (
                        userProfile.gender === 'prefer_not_to_say' ? 'Prefer not to say' : userProfile.gender
                      ) : (
                        'Not specified'
                      )}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                    <Shield className="h-5 w-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Account Role</p>
                    <p className="font-medium text-gray-900 capitalize">{userProfile.role?.replace('_', ' ') || 'User'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Address Information */}
            {userProfile.address && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">Address Information</h3>
                  <button 
                    onClick={() => setIsSettingsModalOpen(true)}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                </div>
                
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                    <Home className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Home Address</p>
                    <div className="font-medium text-gray-900">
                      {userProfile.address.street && <p>{userProfile.address.street}</p>}
                      <p>
                        {[userProfile.address.city, userProfile.address.state].filter(Boolean).join(', ') || 'Not provided'}
                      </p>
                      <p>
                        {[userProfile.address.country, userProfile.address.zipCode].filter(Boolean).join(' ') || 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Account Activity */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Account Activity</h3>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Clock className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Member Since</p>
                    <p className="font-medium text-gray-900">{formatDate(userProfile.createdAt)}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    <Clock className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Login</p>
                    <p className="font-medium text-gray-900">{formatDate(userProfile.lastLogin)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Pet Information */}
            {userPets.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">My Pets</h3>
                  <span className="text-sm text-gray-500">{userPets.length} pet{userPets.length !== 1 ? 's' : ''}</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userPets.map((pet) => (
                    <div key={pet.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center space-x-4">
                        <img
                          src={pet.image_url || `https://placehold.co/60x60/A8D5BA/333333?text=${pet.name?.charAt(0)?.toUpperCase() || 'P'}`}
                          alt={pet.name || 'Pet'}
                          className="h-15 w-15 rounded-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = `https://placehold.co/60x60/A8D5BA/333333?text=${pet.name?.charAt(0)?.toUpperCase() || 'P'}`;
                          }}
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">{pet.name || 'Unknown Pet'}</h4>
                          <p className="text-sm text-gray-500 capitalize">
                            {pet.breed ? `${pet.breed} • ` : ''}{pet.type || 'Unknown type'}
                          </p>
                          <p className="text-sm text-gray-500">
                            {pet.age?.years > 0 && `${pet.age.years} year${pet.age.years !== 1 ? 's' : ''}`}
                            {pet.age?.months > 0 && ` ${pet.age.months} month${pet.age.months !== 1 ? 's' : ''}`}
                            {!pet.age?.years && !pet.age?.months && 'Age not specified'}
                          </p>
                          <div className="flex items-center mt-2">
                            {pet.isCompleted ? (
                              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Complete</span>
                            ) : (
                              <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">Incomplete</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {isSettingsModalOpen && (
        <SettingsModal
          userData={{
            id: userProfile.id,
            name: userProfile.name,
            email: userProfile.email,
            avatar: userProfile.avatar,
            role: userProfile.role,
            location: userProfile.address ? 
              `${userProfile.address.city || ''}, ${userProfile.address.state || ''}`.trim().replace(/^,|,$/, '') || 'Location not set'
              : 'Location not set',
            notificationCount: 0,
            pet: {
              name: userPets.length > 0 ? userPets[0].name : 'No pet yet',
              profileImageUrl: userPets.length > 0 ? userPets[0].image_url : ''
            },
            chatNotifications: 0,
            cartItems: 0,
            bookings: userProfile.totalBookings || 0
          }}
          onClose={() => setIsSettingsModalOpen(false)}
          onUpdate={handleUserDataUpdate}
        />
      )}

      <PhoneVerificationModal
        isOpen={isPhoneVerificationOpen}
        onClose={() => setIsPhoneVerificationOpen(false)}
        userPhone={userProfile.phone}
        onSuccess={handlePhoneVerificationSuccess}
      />

      <ProfileCompletionModal
        isOpen={isProfileCompletionOpen}
        onClose={() => setIsProfileCompletionOpen(false)}
        profile={userProfile}
        onGoToComplete={() => {
          setIsProfileCompletionOpen(false);
          setIsSettingsModalOpen(true);
        }}
      />
    </div>
  );
}