// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\about\page.tsx
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, AlertCircle, ChevronLeft, Star, Users, Award } from 'lucide-react';

export default function AboutStep() {
  const [about, setAbout] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleNext = () => {
    if (about.trim().length < 100) {
      setError('Please provide at least 100 characters about yourself and your experience with pets.');
      return;
    }
    
    // Store the about text in localStorage
    if (typeof window !== 'undefined') {
      const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      localStorage.setItem('providerFormData', JSON.stringify({
        ...currentData,
        about
      }));
    }
    
    setError('');
    router.push('/onboarding/provider/upload-picture');
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setAbout(e.target.value);
    setError('');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Share Your Story</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Tell pet parents about your experience, passion, and what makes you the perfect caregiver for their beloved companions.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Star className="w-5 h-5 text-yellow-300" />
              <span className="text-blue-100">Highlight your experience</span>
            </div>
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Share your passion for pets</span>
            </div>
            <div className="flex items-center space-x-3">
              <Award className="w-5 h-5 text-purple-300" />
              <span className="text-blue-100">Mention special skills</span>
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
              <Heart className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Tell Us About Yourself</h1>
              <p className="text-gray-600">Share your experience with pets</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Tell Us About Yourself</h1>
              <p className="text-gray-600 text-lg">Share your experience and passion for pet care</p>
            </div>
            
            {/* Error Display */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Form */}
            <div className="space-y-6">
              <div>
                <label htmlFor="about" className="block text-sm font-medium text-gray-700 mb-2">
                  About You
                </label>
                <textarea
                  id="about"
                  name="about"
                  value={about}
                  onChange={handleChange}
                  rows={6}
                  className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 resize-none"
                  placeholder="Tell us about your experience with pets, your services, and what makes you passionate about pet care...

Example:
I have been caring for pets for over 5 years...
I specialize in dog walking and pet sitting...
I am passionate about ensuring pets feel safe and loved...
I offer flexible scheduling to meet your needs..."
                  maxLength={2000}
                />
                <div className="flex justify-between items-center mt-2">
                  <span className="text-sm text-gray-500">
                    {about.length}/2000 characters
                  </span>
                  <span className="text-sm text-gray-500">
                    Minimum: 100 characters
                  </span>
                </div>
              </div>
              
              <button 
                onClick={handleNext} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 8 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '73%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}