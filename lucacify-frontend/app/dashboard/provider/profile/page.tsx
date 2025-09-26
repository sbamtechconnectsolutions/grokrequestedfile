//C:\LUCACIFY PROJECT\lucacify-frontend\app\dashboard\provider\profile\page.tsx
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
  Star,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  Loader,
  ArrowLeft,
  Package,
  DollarSign,
  Briefcase,
  Award,
  Users,
  Eye,
  MessageSquare
} from 'lucide-react';
import ServiceProviderSettingsModal from '@/components/modals/ServiceProviderSettingsModal';

interface ServiceProviderProfile {
  id: string;
  displayName: string;
  profileImage: string | null;
  about: string;
  isVerified: boolean;
  status: string;
  verificationCode: string;
  primaryService: string;
  services: string[];
  animals: string[];
  experience: {
    years: number;
    description: string;
  };
  location: {
    address: string;
    city: string;
    state: string;
    coordinates: {
      type: string;
      coordinates: number[];
    };
  };
  serviceRadius: number;
  pricing: {
    hourlyRate: number;
    dayRate: number;
    customRates: Array<{
      service: string;
      rate: number;
      unit: string;
    }>;
  };
  stats: {
    completedJobs: number;
    totalBookings: number;
    rating: number;
    reviewsCount: number;
    views: number;
  };
  performance: {
    responseTime: number;
    acceptanceRate: number;
    completionRate: number;
    lastActive: string;
  };
}

interface UserData {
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
}

export default function ServiceProviderProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userData, setUserData] = useState<UserData | null>(null);
  const [providerProfile, setProviderProfile] = useState<ServiceProviderProfile | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [activeEditSection, setActiveEditSection] = useState('personal');

  // Fetch provider profile
  const fetchProviderProfile = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('lucacify-token');
      
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const response = await fetch(`${apiUrl}/api/provider/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 404) {
        router.push('/onboarding/provider');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch provider profile');
      }

      const data = await response.json();
      
      // FIXED: Properly handle backend response structure
      if (data.success && data.data) {
        setUserData(data.data.user);
        setProviderProfile(data.data.provider);
      } else {
        throw new Error(data.message || 'Failed to load profile');
      }
      
    } catch (err: any) {
      console.error('Profile fetch error:', err);
      setError(err.message || 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviderProfile();
  }, [router]);

  // Handle user data update from settings modal
  const handleUserDataUpdate = (updatedData: any) => {
    setUserData(prev => prev ? { ...prev, ...updatedData } : null);
    // Refresh the full profile to get latest backend data
    fetchProviderProfile();
  };

  // Handle edit button clicks - opens settings modal with specific tab
  const handleEditClick = (section: string) => {
    setActiveEditSection(section);
    setIsSettingsModalOpen(true);
  };

  // Safe helper functions - FIXED: Use actual data instead of hardcoded fallbacks
  const safeToLocaleString = (value: any): string => {
    if (value === null || value === undefined || isNaN(Number(value))) {
      return '0';
    }
    return Number(value).toLocaleString();
  };

  const safeRating = (rating: number | undefined | null): string => {
    if (rating === null || rating === undefined || isNaN(Number(rating))) {
      return '0.0';
    }
    return Number(rating).toFixed(1);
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

  const formatCurrency = (amount: number | null | undefined): string => {
    if (!amount || isNaN(Number(amount))) return '₦0.00';
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN'
    }).format(amount);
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

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      under_review: 'bg-yellow-100 text-yellow-800',
      pending_verification: 'bg-blue-100 text-blue-800',
      suspended: 'bg-red-100 text-red-800'
    };
    return styles[status as keyof typeof styles] || styles.under_review;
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

  if (error || !userData || !providerProfile) {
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
    <>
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
                <h1 className="text-2xl font-bold text-gray-900">Provider Profile</h1>
              </div>
              <button
                onClick={() => router.push('/dashboard/provider')}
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
                      src={userData.avatar || providerProfile.profileImage || `https://placehold.co/120x120/A8D5BA/333333?text=${providerProfile.displayName?.charAt(0)?.toUpperCase() || 'P'}`}
                      alt={providerProfile.displayName || userData.name || 'Provider'}
                      className="h-24 w-24 rounded-full object-cover mx-auto border-4 border-white shadow-lg"
                      onError={(e) => {
                        e.currentTarget.src = `https://placehold.co/120x120/A8D5BA/333333?text=${providerProfile.displayName?.charAt(0)?.toUpperCase() || 'P'}`;
                      }}
                    />
                    <div className="absolute bottom-0 right-1/2 translate-x-1/2 translate-y-2">
                      <div className={`w-6 h-6 rounded-full border-2 border-white ${providerProfile.isVerified ? 'bg-green-500' : 'bg-yellow-400'}`}>
                        {providerProfile.isVerified && <CheckCircle className="h-6 w-6 text-white" />}
                      </div>
                    </div>
                  </div>
                  
                  <h2 className="text-xl font-bold text-gray-900 mb-1">{providerProfile.displayName || userData.name || 'Provider'}</h2>
                  <p className="text-gray-500 mb-2">{providerProfile.primaryService || 'Pet Care Provider'}</p>
                  
                  {/* Status Badge */}
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium mb-4 ${getStatusBadge(providerProfile.status || 'under_review')}`}>
                    {(providerProfile.status || 'under_review').replace('_', ' ').toUpperCase()}
                  </span>
                  
                  {/* Rating */}
                  <div className="flex items-center justify-center mb-4">
                    <Star className="h-5 w-5 text-yellow-400 mr-1" />
                    <span className="text-lg font-semibold text-gray-900">
                      {safeRating(providerProfile.stats?.rating)}
                    </span>
                    <span className="text-gray-500 ml-1">
                      ({safeToLocaleString(providerProfile.stats?.reviewsCount || 0)} reviews)
                    </span>
                  </div>

                  {/* Verification Status */}
                  <div className="space-y-2 mb-6">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Email Verified</span>
                      {userData.isEmailVerified ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Phone Verified</span>
                      {userData.isPhoneVerified ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Provider Verified</span>
                        {providerProfile.isVerified ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-yellow-500" />
                        )}
                      </div>
                      {!providerProfile.isVerified && (
                        <div className="text-xs space-y-1">
                          <p className="text-blue-600">Check status on dashboard</p>
                          <div className="flex items-center space-x-2">
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs font-mono">
                              {providerProfile.verificationCode || 'Loading...'}
                            </code>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(providerProfile.verificationCode || '');
                                alert('Verification code copied!');
                              }}
                              className="text-blue-600 hover:text-blue-700 text-xs"
                            >
                              Copy
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">
                        {safeToLocaleString(providerProfile.stats?.completedJobs || 0)}
                      </div>
                      <div className="text-xs text-gray-500">Completed Jobs</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900">
                        {safeToLocaleString(providerProfile.stats?.views || 0)}
                      </div>
                      <div className="text-xs text-gray-500">Profile Views</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Details */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Professional Information */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">Professional Information</h3>
                  <button 
                    onClick={() => handleEditClick('business')}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Briefcase className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Primary Service</p>
                      <p className="font-medium text-gray-900">{providerProfile.primaryService || 'Not specified'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Award className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Experience</p>
                      <p className="font-medium text-gray-900">
                        {providerProfile.experience?.years ? `${providerProfile.experience.years} years` : 'Not specified'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                      <MapPin className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Service Area</p>
                      <p className="font-medium text-gray-900">
                        {providerProfile.location?.city && providerProfile.location?.state 
                          ? `${providerProfile.location.city}, ${providerProfile.location.state}`
                          : 'Not specified'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                      <Users className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Service Radius</p>
                      <p className="font-medium text-gray-900">
                        {providerProfile.serviceRadius ? `${providerProfile.serviceRadius} km` : 'Not specified'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center">
                      <Shield className="h-5 w-5 text-pink-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Verification Code</p>
                      <p className="font-medium text-gray-900 font-mono text-sm">{providerProfile.verificationCode || 'Not assigned'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                      <Clock className="h-5 w-5 text-teal-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Response Time</p>
                      <p className="font-medium text-gray-900">
                        {providerProfile.performance?.responseTime ? `${providerProfile.performance.responseTime} min` : 'Not available'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Services & Animals */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">Services & Specialization</h3>
                 <button 
                    onClick={() => handleEditClick('business')}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4" />
                    <span>Manage</span>
                  </button>
                </div>
                
                <div className="space-y-6">
                  {/* Services */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Services Offered</h4>
                    <div className="flex flex-wrap gap-2">
                      {providerProfile.services && providerProfile.services.length > 0 ? (
                        providerProfile.services.map((service, index) => (
                          <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                            <Package className="h-3 w-3 mr-1" />
                            {service}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-500 text-sm">No services specified</span>
                      )}
                    </div>
                  </div>

                  {/* Animals */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Animals Cared For</h4>
                    <div className="flex flex-wrap gap-2">
                      {providerProfile.animals && providerProfile.animals.length > 0 ? (
                        providerProfile.animals.map((animal, index) => (
                          <span key={index} className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800">
                            {animal}
                          </span>
                        ))
                      ) : (
                        <span className="text-gray-500 text-sm">No animal types specified</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing Information */}
              {providerProfile.pricing && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">Pricing Information</h3>
                    <button 
                      onClick={() => handleEditClick('pricing')}
                      className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 className="h-4 w-4" />
                      <span>Update</span>
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {providerProfile.pricing.hourlyRate && (
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                          <DollarSign className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Hourly Rate</p>
                          <p className="font-medium text-gray-900">{formatCurrency(providerProfile.pricing.hourlyRate)}/hour</p>
                        </div>
                      </div>
                    )}
                    
                    {providerProfile.pricing.dayRate && (
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Day Rate</p>
                          <p className="font-medium text-gray-900">{formatCurrency(providerProfile.pricing.dayRate)}/day</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Custom Rates */}
                  {providerProfile.pricing.customRates && providerProfile.pricing.customRates.length > 0 && (
                    <div className="mt-6">
                      <h4 className="font-medium text-gray-900 mb-3">Custom Service Rates</h4>
                      <div className="space-y-2">
                        {providerProfile.pricing.customRates.map((rate, index) => (
                          <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                            <span className="text-gray-900">{rate.service}</span>
                            <span className="font-medium text-gray-900">{formatCurrency(rate.rate)}/{rate.unit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Personal Information - FIXED: Use actual backend data */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
                  <button 
                    onClick={() => handleEditClick('personal')}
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
                      <p className="font-medium text-gray-900">{userData.name || 'Not provided'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                      <Mail className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Email Address</p>
                      <p className="font-medium text-gray-900">{userData.email || 'Not provided'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                      <Phone className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Phone Number</p>
                      <p className="font-medium text-gray-900">{userData.phone || 'Not provided'}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Age</p>
                      <p className="font-medium text-gray-900">
                        {userData.dateOfBirth ? (
                          <>
                            {calculateAge(userData.dateOfBirth) !== null ? (
                              <>
                                {calculateAge(userData.dateOfBirth)} years old
                                <span className="text-sm text-gray-500 ml-2">
                                  (Born {formatDate(userData.dateOfBirth)})
                                </span>
                              </>
                            ) : (
                              formatDate(userData.dateOfBirth)
                            )}
                          </>
                        ) : (
                          'Not specified'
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
                        {userData.gender ? (
                          userData.gender === 'prefer_not_to_say' ? 'Prefer not to say' : userData.gender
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
                      <p className="font-medium text-gray-900">Service Provider</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              {providerProfile.performance && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">Performance Metrics</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">
                        {(providerProfile.performance.acceptanceRate || 0).toFixed(0)}%
                      </div>
                      <div className="text-sm text-gray-600">Acceptance Rate</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">
                        {(providerProfile.performance.completionRate || 0).toFixed(0)}%
                      </div>
                      <div className="text-sm text-gray-600">Completion Rate</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-gray-900">
                        {providerProfile.performance.responseTime || 0} min
                      </div>
                      <div className="text-sm text-gray-600">Response Time</div>
                    </div>
                  </div>
                </div>
              )}

              {/* About Section */}
              {providerProfile.about && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-gray-900">About Me</h3>
                    <button 
                      onClick={() => handleEditClick('personal')}
                      className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 className="h-4 w-4" />
                      <span>Edit</span>
                    </button>
                  </div>
                  
                  <p className="text-gray-700 leading-relaxed">{providerProfile.about}</p>
                </div>
              )}

              {/* Account Activity - FIXED: Use actual backend data */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Account Activity</h3>
                
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <Clock className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Last Active</p>
                      <p className="font-medium text-gray-900">
                        {formatDate(providerProfile.performance?.lastActive || userData.lastLogin)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <Calendar className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Provider Since</p>
                      <p className="font-medium text-gray-900">{formatDate(userData.createdAt)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {isSettingsModalOpen && (
        <ServiceProviderSettingsModal
          userData={userData}
          providerProfile={providerProfile} // Add this line
          onClose={() => setIsSettingsModalOpen(false)}
          onUpdate={handleUserDataUpdate}
          initialTab={activeEditSection}
        />
      )}
    </>
  );
}