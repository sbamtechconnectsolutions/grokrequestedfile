// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\select-service\page.tsx
'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Store, AlertCircle, Heart, ChevronLeft, Award, Target, Users } from 'lucide-react';

export default function SelectServiceStep() {
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [error, setError] = useState('');
  const router = useRouter();

  const services = [
    "Dog walkers", "Pet date", "Dog sitters", "Trainer", "Vets", 
    "Grooming", "Boarding", "Pet care givers", "Dog sellers", "Sell products"
  ];

  const toggleService = (service: string) => {
    if (selectedServices.includes(service)) {
      setSelectedServices(prev => prev.filter(s => s !== service));
    } else {
      setSelectedServices(prev => [...prev, service]);
    }
    setError('');
  };

  const handleNext = () => {
    if (selectedServices.length === 0) {
      setError('Please select at least 1 service to offer.');
      return;
    }
    if (selectedServices.length > 3) {
      setError('Please select maximum 3 services to focus on quality.');
      return;
    }

    // Store services in localStorage
    if (typeof window !== 'undefined') {
      const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      localStorage.setItem('providerFormData', JSON.stringify({
        ...currentData,
        services: selectedServices
      }));
    }

    router.push('/onboarding/provider/pet-types');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Store className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Choose Your Services</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Select the services you're most passionate about and experienced with. Quality over quantity - focusing on fewer services helps you build expertise and reputation.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Target className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Focus on your strengths</span>
            </div>
            <div className="flex items-center space-x-3">
              <Award className="w-5 h-5 text-yellow-300" />
              <span className="text-blue-100">Build expertise & reputation</span>
            </div>
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-purple-300" />
              <span className="text-blue-100">Match with right customers</span>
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
              <Store className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Store className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Select Services</h1>
              <p className="text-gray-600">Choose 1-3 services you want to offer</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Select Your Services</h1>
              <p className="text-gray-600 text-lg">What services would you like to provide? (You can select up to 3 services)</p>
            </div>

            {/* Mobile Quality Focus Notice */}
            <div className="lg:hidden mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Target className="h-4 w-4 text-blue-600" />
                <span className="text-blue-800 font-medium text-sm">Quality Focus</span>
              </div>
              <p className="text-blue-700 text-xs">
                Choose fewer services to build expertise and provide the best care for pets.
              </p>
            </div>
            
            {/* Error Message */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Form */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Available Services
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {services.map(service => (
                    <button 
                      key={service} 
                      onClick={() => toggleService(service)} 
                      className={`p-4 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        selectedServices.includes(service) 
                          ? 'border-blue-600 bg-blue-50 shadow-md' 
                          : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex flex-col items-center space-y-2">
                        <Heart className={`h-5 w-5 ${
                          selectedServices.includes(service) ? 'text-blue-600' : 'text-gray-400'
                        }`} />
                        <span className={`text-sm font-medium text-center ${
                          selectedServices.includes(service) ? 'text-blue-600' : 'text-gray-700'
                        }`}>
                          {service}
                        </span>
                        {selectedServices.includes(service) && (
                          <div className="w-4 h-4 bg-blue-600 rounded-full flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="text-center">
                <span className="text-sm text-gray-500">
                  Selected: {selectedServices.length} / 3 maximum
                </span>
              </div>
              
              <button 
                onClick={handleNext} 
                disabled={selectedServices.length === 0}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 10 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '91%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}