// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\register\page.tsx
'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { User, ChevronLeft, Sparkles, Shield, Users, ArrowRight } from 'lucide-react';
import Image from 'next/image';

// Service Provider Registration Landing Page
export default function ServiceProviderRegistrationFlow() {
  const router = useRouter();

  const startRegistration = () => {
    // Navigate to the create account page to begin registration
    router.push('/onboarding/provider/create-account');
  };

  return (
    <div className="min-h-screen bg-gray-50">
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
                  
                  <h2 className="text-4xl font-bold mb-6">Join Our Community</h2>
                  <p className="text-xl text-blue-100 mb-8 leading-relaxed">
                    Connect with pet owners in your area and build a thriving pet care business. Our platform makes it easy to manage bookings and grow your services.
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Shield className="w-5 h-5 text-green-300" />
                      <span className="text-blue-100">Secure account creation</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Users className="w-5 h-5 text-purple-300" />
                      <span className="text-blue-100">Connect with pet owners</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Sparkles className="w-5 h-5 text-yellow-300" />
                      <span className="text-blue-100">Professional profile setup</span>
                    </div>
                  </div>
                </div>
                
                {/* Decorative elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500 rounded-full opacity-10 transform translate-x-32 -translate-y-32"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400 rounded-full opacity-10 transform -translate-x-24 translate-y-24"></div>
              </div>

              {/* Right Side - Registration Form */}
              <div className="flex-1 p-12">
                <div className="max-w-md mx-auto">
                  {/* Header with Back Button */}
                  <div className="flex items-center justify-between mb-8">
                    <button
                      className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200"
                      onClick={() => router.back()}
                    >
                      <ChevronLeft className="h-5 w-5 text-gray-600" />
                    </button>
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <User className="h-4 w-4 text-white" />
                    </div>
                  </div>

                  <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
                    Welcome to Lucacify
                  </h1>

                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                      <h3 className="text-blue-900 font-semibold mb-2">Ready to get started?</h3>
                      <p className="text-blue-700 text-sm">
                        Join thousands of trusted service providers who are already building successful pet care businesses with our platform.
                      </p>
                    </div>

                    <button 
                      onClick={startRegistration}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
                    >
                      <span>Start Registration</span>
                      <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                    </button>

                    <div className="text-center">
                      <p className="text-gray-600 text-sm">
                        Already have an account?{' '}
                        <button
                          onClick={() => router.push('/auth/login')}
                          className="text-blue-600 hover:text-blue-700 font-medium"
                        >
                          Sign in here
                        </button>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="bg-white rounded-3xl shadow-2xl p-8">
                {/* Mobile Header */}
                <div className="flex items-center justify-between mb-8">
                  <button
                    className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200"
                    onClick={() => router.back()}
                  >
                    <ChevronLeft className="h-5 w-5 text-gray-600" />
                  </button>
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <User className="h-4 w-4 text-white" />
                  </div>
                </div>

                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <User className="h-8 w-8 text-blue-600" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">Service Provider Registration</h1>
                  <p className="text-gray-600">Start your journey with Lucacify</p>
                </div>

                {/* Mobile Benefits */}
                <div className="mb-8 bg-blue-50 rounded-lg p-6">
                  <h3 className="font-semibold text-blue-900 mb-3">What you'll get:</h3>
                  <div className="space-y-2 text-sm text-blue-700">
                    <div className="flex items-center space-x-2">
                      <Shield className="w-4 h-4 text-blue-600" />
                      <span>Secure account creation</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      <span>Connect with pet owners</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <span>Professional profile setup</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                    <h3 className="text-blue-900 font-semibold mb-2">Join Our Community</h3>
                    <p className="text-blue-700 text-sm">
                      Connect with pet owners in your area and build a thriving pet care business. 
                      Our platform makes it easy to manage bookings, communicate with customers, and grow your services.
                    </p>
                  </div>

                  <button 
                    onClick={startRegistration}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
                  >
                    <span>Start Registration</span>
                    <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                  </button>

                  <div className="text-center">
                    <p className="text-gray-600 text-sm">
                      Already have an account?{' '}
                      <button
                        onClick={() => router.push('/auth/login')}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        Sign in here
                      </button>
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}