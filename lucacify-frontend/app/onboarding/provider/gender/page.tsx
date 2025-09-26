// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\gender\page.tsx
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, ChevronLeft, Users, Shield, Heart } from 'lucide-react';

export default function GenderStep() {
  const [selectedGender, setSelectedGender] = useState('');
  const router = useRouter();

  const handleGenderSelect = (gender: string) => {
    setSelectedGender(gender.toLowerCase());
    
    // Store gender in localStorage
    if (typeof window !== 'undefined') {
      const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      localStorage.setItem('providerFormData', JSON.stringify({
        ...currentData,
        gender: gender.toLowerCase()
      }));
    }
    
    // Navigate after a short delay to show selection
    setTimeout(() => {
      router.push('/onboarding/provider/age');
    }, 300);
  };

  const genderOptions = ['Male', 'Female', 'Other', 'Prefer not to say'];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Personalized Experience</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Help us create a personalized experience that matches your preferences and connects you with the right pet parents in your area.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Shield className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Your privacy is protected</span>
            </div>
            <div className="flex items-center space-x-3">
              <Heart className="w-5 h-5 text-red-300" />
              <span className="text-blue-100">Inclusive and welcoming</span>
            </div>
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-purple-300" />
              <span className="text-blue-100">Better matching with families</span>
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
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Select Your Gender</h1>
              <p className="text-gray-600">This helps us personalize your experience</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Select Your Gender</h1>
              <p className="text-gray-600 text-lg">Choose the option that best describes you</p>
            </div>

            {/* Mobile Privacy Notice */}
            <div className="lg:hidden mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="text-blue-800 font-medium text-sm">Privacy Protected</span>
              </div>
              <p className="text-blue-700 text-xs">
                This information helps us personalize your experience and is kept completely private.
              </p>
            </div>

            {/* Gender Options */}
            <div className="space-y-4">
              {genderOptions.map(gender => (
                <button
                  key={gender}
                  onClick={() => handleGenderSelect(gender)}
                  className={`w-full p-4 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    selectedGender === gender.toLowerCase() 
                      ? 'border-blue-600 bg-blue-50 shadow-md' 
                      : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-medium ${
                      selectedGender === gender.toLowerCase() ? 'text-blue-600' : 'text-gray-700'
                    }`}>
                      {gender}
                    </span>
                    {selectedGender === gender.toLowerCase() && (
                      <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 6 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '55%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}