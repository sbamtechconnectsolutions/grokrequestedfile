// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\account-created\page.tsx
'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, ChevronLeft, Sparkles, Users, Award, ArrowRight } from 'lucide-react';

export default function AccountCreatedStep() {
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
              <Sparkles className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Welcome to Our Community!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              You've successfully created your account. Now let's build your service provider profile to connect you with pet parents who need your expertise.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">What's coming next:</h3>
            <div className="space-y-3 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-green-300" />
                <span>Complete your personal profile</span>
              </div>
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-yellow-300" />
                <span>Showcase your services & skills</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-purple-300" />
                <span>Start connecting with clients</span>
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
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Account Created!</h1>
              <p className="text-gray-600">Your account has been successfully created</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Account Created Successfully!</h1>
              <p className="text-gray-600 text-lg">Let's set up your service provider profile</p>
            </div>

            {/* Success Icon */}
            <div className="mb-8">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="h-12 w-12 text-green-600" />
              </div>
            </div>
            
            {/* Info Card */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <p className="text-blue-800 font-medium mb-2">What's next?</p>
              <p className="text-blue-700 text-sm">
                We'll help you create a complete profile to attract customers and showcase your services.
              </p>
            </div>

            {/* Mobile Benefits */}
            <div className="lg:hidden mb-8 bg-white rounded-lg border border-gray-200 shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-3">Coming up:</h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span>Complete your personal profile</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Award className="w-4 h-4 text-blue-500" />
                  <span>Showcase your services & skills</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-blue-500" />
                  <span>Start connecting with clients</span>
                </div>
              </div>
            </div>

            {/* Continue Button */}
            <button 
              onClick={handleNext} 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
            >
              <span>Continue Setup</span>
              <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
            </button>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 3 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '27%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}