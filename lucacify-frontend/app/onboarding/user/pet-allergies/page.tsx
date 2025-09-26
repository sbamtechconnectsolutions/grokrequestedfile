'use client'
import React, { useState, useEffect } from 'react'
import { ChevronLeft, AlertTriangle, Heart } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function PetAllergiesScreen() {
  const router = useRouter()
  const [hasAllergies, setHasAllergies] = useState<string | null>(null)
  const [petType, setPetType] = useState('pet')
  const [petName, setPetName] = useState('')

  useEffect(() => {
    const storedType = localStorage.getItem('selectedPetType') || 'pet'
    const storedName = localStorage.getItem('selectedPetName') || localStorage.getItem('petName') || 'pet'
    setPetType(storedType)
    setPetName(storedName)
  }, [])

  const handleSelection = (value: 'yes' | 'no') => {
    setHasAllergies(value)
    localStorage.setItem('petHasAllergies', value)

    // Small delay for visual feedback
    setTimeout(() => {
      if (value === 'yes') {
        // Go to allergies details page to add allergy info
        router.push('/onboarding/user/pet-allergies-details')
      } else {
        // Skip allergies details and go directly to summary page
        router.push('/onboarding/user/pet-summary')
      }
    }, 300)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Allergy Assessment</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Understanding your {petName || petType}'s allergies helps us provide better 
              care recommendations and emergency preparedness information.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Why this matters:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Emergency care preparation</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Safe treatment recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Medication compatibility checks</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Diet and environment guidance</span>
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
              <AlertTriangle className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Allergy Check
              </h1>
              <p className="text-gray-600">
                Does your <span className="capitalize font-semibold text-blue-600">{petName || petType}</span> have any allergies?
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                <span className="capitalize text-blue-600">{petName || petType}</span> Allergy Assessment
              </h1>
              <p className="text-gray-600 text-lg">
                Let us know if your pet has any known allergies or sensitivities
              </p>
            </div>

            {/* Allergy Selection */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Known Allergies
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => handleSelection('no')}
                    className={`relative p-6 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 ${
                      hasAllergies === 'no'
                        ? 'border-green-500 bg-green-50 shadow-md'
                        : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        hasAllergies === 'no' ? 'bg-green-500' : 'bg-gray-200'
                      }`}>
                        <Heart className={`h-6 w-6 ${
                          hasAllergies === 'no' ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div className="text-center">
                        <span className={`font-semibold block ${
                          hasAllergies === 'no' ? 'text-green-600' : 'text-gray-700'
                        }`}>
                          No Allergies
                        </span>
                        <span className="text-sm text-gray-500 mt-1 block">
                          No known allergies
                        </span>
                      </div>
                    </div>
                    {hasAllergies === 'no' && (
                      <div className="absolute top-3 right-3">
                        <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </button>

                  <button
                    onClick={() => handleSelection('yes')}
                    className={`relative p-6 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 ${
                      hasAllergies === 'yes'
                        ? 'border-orange-500 bg-orange-50 shadow-md'
                        : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        hasAllergies === 'yes' ? 'bg-orange-500' : 'bg-gray-200'
                      }`}>
                        <AlertTriangle className={`h-6 w-6 ${
                          hasAllergies === 'yes' ? 'text-white' : 'text-gray-600'
                        }`} />
                      </div>
                      <div className="text-center">
                        <span className={`font-semibold block ${
                          hasAllergies === 'yes' ? 'text-orange-600' : 'text-gray-700'
                        }`}>
                          Has Allergies
                        </span>
                        <span className="text-sm text-gray-500 mt-1 block">
                          Known allergies present
                        </span>
                      </div>
                    </div>
                    {hasAllergies === 'yes' && (
                      <div className="absolute top-3 right-3">
                        <div className="w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </button>
                </div>
              </div>

              {/* Info Box */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">i</span>
                  </div>
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">Important Note</p>
                    <p>If your pet has allergies, we'll ask for specific details next to help ensure their safety and proper care.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 6 of 6</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}