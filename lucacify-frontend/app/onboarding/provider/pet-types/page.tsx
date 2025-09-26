// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\pet-types\page.tsx
'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PawPrint, AlertCircle, CheckCircle, ChevronLeft, Award, Heart, Users } from 'lucide-react';

export default function PetTypeStep() {
  const [selectedPetTypes, setSelectedPetTypes] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [error, setError] = useState('');
  const router = useRouter();

  const petTypes = ["Dogs", "Cats", "Monkeys", "Squirrels", "Parrots", "Birds", "Rabbits"];

  // Load selected services from localStorage on component mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      if (storedData.services && storedData.services.length > 0) {
        setSelectedServices(storedData.services);
      }
    }
  }, []);

  const togglePetType = (pet: string) => {
    if (selectedPetTypes.includes(pet)) {
      setSelectedPetTypes(prev => prev.filter(p => p !== pet));
    } else {
      setSelectedPetTypes(prev => [...prev, pet]);
    }
    setError('');
  };

  const handleNext = () => {
    if (selectedPetTypes.length === 0) {
      setError('Please select at least one type of pet you can provide services for.');
      return;
    }

    // Store pet types in localStorage
    if (typeof window !== 'undefined') {
      const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      localStorage.setItem('providerFormData', JSON.stringify({
        ...currentData,
        petTypes: selectedPetTypes
      }));
    }

    router.push('/onboarding/provider/success');
  };

  // Function to format services list grammatically
  const formatServicesList = (services: string[]): string => {
    if (services.length === 0) return '';
    if (services.length === 1) return services[0];
    if (services.length === 2) return `${services[0]} and ${services[1]}`;
    
    const lastService = services[services.length - 1];
    const otherServices = services.slice(0, -1).join(', ');
    return `${otherServices}, and ${lastService}`;
  };

  const getQuestionText = (): string => {
    if (selectedServices.length === 0) {
      return "Which types of pets can you provide services for?";
    }
    
    const servicesList = formatServicesList(selectedServices);
    return `Which types of pets can you provide ${servicesList} services for?`;
  };

  const getDescriptionText = (): string => {
    if (selectedServices.length === 0) {
      return "Select all pet types you're comfortable working with";
    }
    
    return `Select all pet types you can professionally serve with your chosen services`;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <PawPrint className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Almost There!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Choose the pet types you're most comfortable and experienced with. This helps us match you with the right families and ensures the best care for every furry friend.
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Award className="w-5 h-5 text-yellow-300" />
              <span className="text-blue-100">Showcase your expertise</span>
            </div>
            <div className="flex items-center space-x-3">
              <Heart className="w-5 h-5 text-red-300" />
              <span className="text-blue-100">Match with right families</span>
            </div>
            <div className="flex items-center space-x-3">
              <Users className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Build trust with pet parents</span>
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
              <PawPrint className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <PawPrint className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Pet Specialization</h1>
              <p className="text-gray-600">{getDescriptionText()}</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Pet Specialization</h1>
              <p className="text-gray-600 text-lg">{getQuestionText()}</p>
            </div>

            {/* Show selected services context */}
            {selectedServices.length > 0 && (
              <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">Your Selected Services:</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedServices.map((service, index) => (
                    <span 
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {service}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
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
                  Pet Types You Can Serve
                </label>
                <div className="space-y-3">
                  {petTypes.map(pet => (
                    <button 
                      key={pet} 
                      onClick={() => togglePetType(pet)} 
                      className={`w-full p-4 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        selectedPetTypes.includes(pet) 
                          ? 'border-blue-600 bg-blue-50 shadow-md' 
                          : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            selectedPetTypes.includes(pet) ? 'bg-blue-600' : 'bg-gray-200'
                          }`}>
                            <PawPrint className={`h-4 w-4 ${
                              selectedPetTypes.includes(pet) ? 'text-white' : 'text-gray-600'
                            }`} />
                          </div>
                          <span className={`font-medium ${
                            selectedPetTypes.includes(pet) ? 'text-blue-600' : 'text-gray-700'
                          }`}>
                            {pet}
                          </span>
                        </div>
                        {selectedPetTypes.includes(pet) && (
                          <CheckCircle className="h-5 w-5 text-blue-600" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="text-center">
                <span className="text-sm text-gray-500">
                  Selected: {selectedPetTypes.length} pet type{selectedPetTypes.length !== 1 ? 's' : ''}
                </span>
              </div>
              
              <button 
                onClick={handleNext} 
                disabled={selectedPetTypes.length === 0}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Complete Registration
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 11 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}