// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\age\page.tsx
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, ChevronLeft, Calendar, Shield, Lock } from 'lucide-react';

export default function AgeStep() {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 80 }, (_, i) => currentYear - 18 - i);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const days = Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0'));

  const [ageData, setAgeData] = useState({
    day: '01',
    month: 'January',
    year: years[0].toString()
  });

  const router = useRouter();

  const handleDateChange = (part: string, value: string) => {
    setAgeData(prev => ({ ...prev, [part]: value }));
  };

  const handleNext = () => {
    // Store age data in localStorage
    if (typeof window !== 'undefined') {
      const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      localStorage.setItem('providerFormData', JSON.stringify({
        ...currentData,
        age: ageData
      }));
    }
    
    router.push('/onboarding/provider/about');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Calendar className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Age Verification</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              We need to verify that you're at least 18 years old to provide pet care services. Your personal information is kept private and secure.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Lock className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Your information is private</span>
            </div>
            <div className="flex items-center space-x-3">
              <Shield className="w-5 h-5 text-yellow-300" />
              <span className="text-blue-100">Required for safety verification</span>
            </div>
            <div className="flex items-center space-x-3">
              <User className="w-5 h-5 text-purple-300" />
              <span className="text-blue-100">Must be 18+ to provide services</span>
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
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Your Date of Birth</h1>
              <p className="text-gray-600">This information is kept private</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Your Date of Birth</h1>
              <p className="text-gray-600 text-lg">Please provide your date of birth for verification</p>
            </div>

            {/* Mobile Privacy Notice */}
            <div className="lg:hidden mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="text-blue-800 font-medium text-sm">Privacy Protected</span>
              </div>
              <p className="text-blue-700 text-xs">
                Your date of birth is used for age verification only and is kept completely private.
              </p>
            </div>

            {/* Form */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date of Birth
                </label>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Day</label>
                    <select 
                      value={ageData.day} 
                      onChange={(e) => handleDateChange('day', e.target.value)} 
                      className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                    >
                      {days.map(day => (
                        <option key={day} value={day}>{day}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Month</label>
                    <select 
                      value={ageData.month} 
                      onChange={(e) => handleDateChange('month', e.target.value)} 
                      className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                    >
                      {months.map(month => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Year</label>
                    <select 
                      value={ageData.year} 
                      onChange={(e) => handleDateChange('year', e.target.value)} 
                      className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                    >
                      {years.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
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
              <p className="text-sm text-gray-500 mb-2">Step 7 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '64%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}