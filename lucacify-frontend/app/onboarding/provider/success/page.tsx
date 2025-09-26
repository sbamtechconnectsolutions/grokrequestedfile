// Fixed success page - Works with Unified User Model
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Check, Loader, AlertCircle, ChevronLeft, Trophy, Star, Sparkles } from 'lucide-react';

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
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  age: {
    day: string;
    month: string;
    year: string;
  };
}

export default function KycCompleteStep() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  // Get form data from localStorage if needed
  const getFormData = (): FormData => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('providerFormData');
      if (stored) {
        return JSON.parse(stored);
      }
    }
    
    return {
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
      location: { city: '', state: '', address: '' },
      age: { day: '01', month: 'January', year: new Date().getFullYear().toString() }
    };
  };
  // Convert age object to dateOfBirth string
  const convertAgeToDateOfBirth = (ageData: any): string | null => {
    if (!ageData || !ageData.day || !ageData.month || !ageData.year) {
      return null;
    }
    
    const monthMap: { [key: string]: string } = {
      'January': '01', 'February': '02', 'March': '03', 'April': '04',
      'May': '05', 'June': '06', 'July': '07', 'August': '08',
      'September': '09', 'October': '10', 'November': '11', 'December': '12'
    };
    
    const month = monthMap[ageData.month] || '01';
    const day = ageData.day.padStart(2, '0');
    
    return `${ageData.year}-${month}-${day}`;
  };
  // Update root-level user data
  const updateUserData = async (formData: FormData) => {
    try {
      const dateOfBirth = convertAgeToDateOfBirth(formData.age);
      
      const userData = {
        dateOfBirth,
        gender: formData.gender || null,
        address: formData.address || formData.location || {}
      };

    console.log('Updating user profile with:', userData);
      
      const { serviceProviderApi } = await import('@/lib/api');
      const result = await serviceProviderApi.updateUserProfile(userData);
      
      console.log('User profile updated successfully:', result);
      return result;
      
    } catch (error) {
      console.error('Failed to update user profile:', error);
      throw error;
    }
  };
  const handleCompleteOnboarding = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        throw new Error('Authentication required');
      }

      const { serviceProviderApi } = await import('@/lib/api');
      const formData = getFormData();

      // Update the existing ServiceProvider profile with onboarding data
      const updateData: any = {
        displayName: formData.name || 'Service Provider',
        about: formData.about || 'Passionate about pet care',
        location: {
          city: formData.location?.city || 'Unknown',
          state: formData.location?.state || 'Unknown',
          address: formData.location?.address || '',
          coordinates: {
            type: 'Point',
            coordinates: [0, 0] // Always include proper coordinates
          }
        },
        serviceRadius: 10,
        experience: {
          years: 1,
          description: formData.about || 'Passionate about providing quality pet care services'
        },
        certifications: [],
        businessInfo: {
          isRegistered: false,
          registrationNumber: null,
          taxId: null
        },
        contactPreferences: {
          phone: true,
          email: true,
          inApp: true
        }
      };

      // Add profile image URL if provided
      if (formData.profilePicture?.url) {
        updateData.profileImage = formData.profilePicture.url;
        console.log('Profile image URL added to update:', formData.profilePicture.url);
      }

      console.log('Updating ServiceProvider profile with:', updateData);
      await serviceProviderApi.updateProfile(updateData);

      // Update services separately (uses different endpoint)
      if (formData.services.length > 0 || formData.petTypes.length > 0) {
        const servicesData = {
          services: formData.services.length > 0 ? formData.services : ['Pet care'],
          petTypes: formData.petTypes.length > 0 ? formData.petTypes : ['Dogs', 'Cats'],
          pricing: {
            hourlyRate: 2000,
            dayRate: 5000,
            customRates: []
          }
        };
        
        console.log('Updating services with:', servicesData);
          await serviceProviderApi.updateServices(servicesData);
        }

        // NEW: Update root-level user data (age, gender, address)
        try {
          await updateUserData(formData);
          console.log('User profile data updated successfully');
        } catch (userUpdateError) {
          console.warn('Failed to update user profile, but continuing:', userUpdateError);
          // Don't fail the entire registration for this
        }
        
        localStorage.removeItem('providerFormData');
        console.log('ServiceProvider registration completed successfully');
        router.push('/dashboard/provider');
      
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to complete registration';
      console.error('Setup error:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 relative">
              <Trophy className="h-12 w-12 text-white" />
              <div className="absolute -top-2 -right-2">
                <Star className="h-8 w-8 text-yellow-300 fill-current" />
              </div>
            </div>
            <h2 className="text-4xl font-bold mb-4">Congratulations!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              You've successfully completed your registration as a Lucacify service provider! Welcome to our community of trusted pet care professionals.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Your journey starts now:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-300" />
                <span>Profile setup complete</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-yellow-300" />
                <span>Ready to receive bookings</span>
              </div>
              <div className="flex items-center space-x-2">
                <Trophy className="h-4 w-4 text-purple-300" />
                <span>Join our professional community</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Success Content */}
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
            <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
              <CheckCircle className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Success Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full text-center">
            {/* Mobile Header */}
            <div className="lg:hidden mb-8">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Registration Complete!</h1>
              <p className="text-gray-600">You're ready to start offering your services</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Registration Complete!</h1>
              <p className="text-gray-600 text-lg">Welcome to the Lucacify service provider community</p>
            </div>

            {/* Success Animation */}
            <div className="mb-8 relative">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 relative animate-pulse">
                <Check className="h-12 w-12 text-green-600" />
                <div className="absolute -top-2 -right-2">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
              
              {/* Celebration Icons */}
              <div className="absolute inset-0 pointer-events-none">
                <Star className="absolute top-4 left-8 h-6 w-6 text-yellow-400 fill-current animate-bounce" style={{animationDelay: '0.5s'}} />
                <Trophy className="absolute bottom-8 right-8 h-5 w-5 text-yellow-500 animate-bounce" style={{animationDelay: '2s'}} />
              </div>
            </div>
            
            {/* What's Next Card */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
              <p className="text-blue-800 font-semibold mb-3">What happens next?</p>
              <div className="text-left space-y-2 text-sm text-blue-700">
                <div className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                  <span>Check your email for verification instructions</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                  <span>Our team will review your application</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                  <span>You'll be notified once approved</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                  <span>Start receiving bookings from customers!</span>
                </div>
              </div>
            </div>

            {/* Mobile Benefits */}
            <div className="lg:hidden mb-6 bg-white rounded-lg border border-gray-200 shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Your journey starts:</h3>
              <div className="grid grid-cols-1 gap-3 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Profile setup complete</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 text-blue-500" />
                  <span>Ready to receive bookings</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Trophy className="h-4 w-4 text-yellow-500" />
                  <span>Professional community access</span>
                </div>
              </div>
            </div>
            
            {/* Error Display */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}
            
            {/* Welcome Card */}
            <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
              <p className="text-gray-700 text-sm">
                You've completed your registration as a Lucacify service provider! You can now start setting up your services and begin your journey in our pet care community.
              </p>
            </div>
            
            {/* Dashboard Button */}
            <button 
              onClick={handleCompleteOnboarding}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
            >
              {loading ? <Loader className="animate-spin mr-2" size={20} /> : null}
              <span>{loading ? 'Setting up...' : 'Go to Dashboard'}</span>
              {!loading && <Sparkles className="h-5 w-5 ml-2 group-hover:animate-spin" />}
            </button>

            {/* Completion Badge */}
            <div className="mt-8 inline-flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-medium">
              <CheckCircle className="h-4 w-4 mr-2" />
              Setup Complete
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}