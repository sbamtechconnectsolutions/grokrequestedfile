'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'

export default function PetGenderScreen() {
  const router = useRouter()
  const [petType, setPetType] = useState('Pet')
  const [selectedGender, setSelectedGender] = useState<string | null>(null)

  useEffect(() => {
    const storedType = localStorage.getItem('selectedPetType') || 'Pet'
    setPetType(storedType)
  }, [])

  const handleNext = () => {
    if (!selectedGender) return
    localStorage.setItem('petGender', selectedGender)
    router.push('/onboarding/user/pet-breed')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">
                {petType.toLowerCase() === 'dog' ? '🐕' : 
                 petType.toLowerCase() === 'cat' ? '🐱' : '🐾'}
              </span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Choose Your {petType}'s Gender</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              This helps us provide more accurate health recommendations and 
              connect you with relevant pet care information.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Why we ask:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Gender-specific health insights</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Tailored care recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Relevant community connections</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between p-6 lg:p-8">
          <button
            onClick={() => router.back()}
            className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200"
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm">
                {petType.toLowerCase() === 'dog' ? '🐕' : 
                 petType.toLowerCase() === 'cat' ? '🐱' : '🐾'}
              </span>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">
                  {petType.toLowerCase() === 'dog' ? '🐕' : 
                   petType.toLowerCase() === 'cat' ? '🐱' : '🐾'}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                What's your <span className="capitalize text-blue-600">{petType}</span>'s gender?
              </h1>
              <p className="text-gray-600">
                This helps us personalize your experience
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                Select Your <span className="capitalize text-blue-600">{petType}</span>'s Gender
              </h1>
              <p className="text-gray-600 text-lg">
                Choose the gender that best describes your pet
              </p>
            </div>

            {/* Gender Selection */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Gender
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setSelectedGender('Male')}
                    className={`relative p-6 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                      selectedGender === 'Male'
                        ? 'border-blue-600 bg-blue-50 shadow-md'
                        : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        selectedGender === 'Male' ? 'bg-blue-600' : 'bg-gray-200'
                      }`}>
                        <span className={`text-xl ${
                          selectedGender === 'Male' ? 'text-white' : 'text-gray-600'
                        }`}>♂</span>
                      </div>
                      <span className={`font-medium ${
                        selectedGender === 'Male' ? 'text-blue-600' : 'text-gray-700'
                      }`}>
                        Male
                      </span>
                    </div>
                    {selectedGender === 'Male' && (
                      <div className="absolute top-3 right-3">
                        <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </button>

                  <button
                    onClick={() => setSelectedGender('Female')}
                    className={`relative p-6 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                      selectedGender === 'Female'
                        ? 'border-blue-600 bg-blue-50 shadow-md'
                        : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        selectedGender === 'Female' ? 'bg-blue-600' : 'bg-gray-200'
                      }`}>
                        <span className={`text-xl ${
                          selectedGender === 'Female' ? 'text-white' : 'text-gray-600'
                        }`}>♀</span>
                      </div>
                      <span className={`font-medium ${
                        selectedGender === 'Female' ? 'text-blue-600' : 'text-gray-700'
                      }`}>
                        Female
                      </span>
                    </div>
                    {selectedGender === 'Female' && (
                      <div className="absolute top-3 right-3">
                        <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedGender}
                onClick={handleNext}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 3 of 6</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '50%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}