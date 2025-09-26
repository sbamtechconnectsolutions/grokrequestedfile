// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\get-to-know-you\page.tsx
'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { User, ChevronLeft, ArrowRight, Star, Users, Award, Sparkles } from 'lucide-react';

export default function GetToKnowYouStep() {
  const router = useRouter();

  const handleNext = () => {
    router.push('/onboarding/provider/gender');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Star className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Build Your Profile</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Create a comprehensive profile that showcases your expertise and helps pet parents discover the perfect caregiver for their beloved companions.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">What we'll cover:</h3>
            <div className="space-y-3 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-green-300" />
                <span>Personal information</span>
              </div>
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-yellow-300" />
                <span>Your services & expertise</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-purple-300" />
                <span>Experience with pets</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-pink-300" />
                <span>Profile photo & portfolio</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Content */}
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

        {/* Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full text-center">
            {/* Mobile Header */}
            <div className="lg:hidden mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Let's Get to Know You</h1>
              <p className="text-gray-600">Help customers discover your services</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Let's Get to Know You</h1>
              <p className="text-gray-600 text-lg">Build your professional profile step by step</p>
            </div>

            {/* Main Icon */}
            <div className="mb-8">
              <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <User className="h-12 w-12 text-blue-600" />
              </div>
            </div>
            
            {/* Info Card */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <p className="text-blue-800 font-medium mb-2">Profile Setup</p>
              <p className="text-blue-700 text-sm">
                We'll need some basic information to create your service provider profile and help customers find you.
              </p>
            </div>

            {/* Mobile What We'll Cover */}
            <div className="lg:hidden mb-8 bg-white rounded-lg border border-gray-200 shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-3">What we'll cover:</h3>
              <div className="grid grid-cols-2 gap-3 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4 text-blue-500" />
                  <span>Personal info</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Award className="w-4 h-4 text-blue-500" />
                  <span>Your services</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span>Pet experience</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  <span>Profile photo</span>
                </div>
              </div>
            </div>

            {/* Start Button */}
            <button 
              onClick={handleNext} 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
            >
              <span>Let's Start</span>
              <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
            </button>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 4 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '36%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}