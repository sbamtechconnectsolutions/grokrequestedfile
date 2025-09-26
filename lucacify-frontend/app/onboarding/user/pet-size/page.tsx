'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Calendar } from 'lucide-react'

export default function PetSizeScreen() {
  const router = useRouter()
  const [petType, setPetType] = useState('Dog')
  const [petName, setPetName] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [age, setAge] = useState('')

  const sizeRanges = [
    { value: '0-7', label: '0-7 kg', description: 'Very Small' },
    { value: '8-18', label: '8-18 kg', description: 'Small' },
    { value: '19-45', label: '19-45 kg', description: 'Medium' },
    { value: '45-100', label: '45-100 kg', description: 'Large' }
  ]

  useEffect(() => {
    const storedType = localStorage.getItem('selectedPetType') || 'Dog'
    const storedName = localStorage.getItem('selectedPetName') || localStorage.getItem('petName') || ''
    setPetType(storedType)
    setPetName(storedName)
    
    // Load existing data if any
    const existingSize = localStorage.getItem('petSize')
    const existingAge = localStorage.getItem('petAge')
    if (existingSize) setSelectedSize(existingSize)
    if (existingAge) setAge(existingAge)
  }, [])

  const handleNext = () => {
    if (!selectedSize) {
      alert('Please select a size category')
      return
    }
    
    if (!age.trim()) {
      alert('Please enter your pet\'s age')
      return
    }
    
    localStorage.setItem('petSize', selectedSize)
    localStorage.setItem('petAge', age.trim())
    router.push('/onboarding/user/pet-description')
  }

  const handleAgeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAge(e.target.value)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">⚖️</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">{petType} Size & Age</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Understanding your {petName || petType.toLowerCase()}'s size and age helps us provide accurate 
              nutritional recommendations, exercise guidelines, and health insights.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Size & age-based recommendations:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Appropriate food portions</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Exercise duration and intensity</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Health screening schedules</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Medication dosage guidance</span>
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
              <span className="text-white text-sm">⚖️</span>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚖️</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {petName ? (
                  <span><span className="text-blue-600">{petName}</span>'s Size & Age</span>
                ) : (
                  <span>Your <span className="capitalize text-blue-600">{petType}</span>'s Details</span>
                )}
              </h1>
              <p className="text-gray-600">
                Tell us about your pet's size and age
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                {petName ? (
                  <span><span className="text-blue-600">{petName}</span>'s Size & Age</span>
                ) : (
                  <span><span className="capitalize text-blue-600">{petType}</span> Details</span>
                )}
              </h1>
              <p className="text-gray-600 text-lg">
                Choose the size category and enter the age for your pet
              </p>
            </div>

            <div className="space-y-8">
              {/* Size Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Weight Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {sizeRanges.map((size) => (
                    <button
                      key={size.value}
                      onClick={() => setSelectedSize(size.value)}
                      className={`relative p-4 rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        selectedSize === size.value
                          ? 'border-blue-600 bg-blue-50 shadow-md'
                          : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex flex-col items-center space-y-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          selectedSize === size.value ? 'bg-blue-600' : 'bg-gray-200'
                        }`}>
                          <span className={`text-lg font-bold ${
                            selectedSize === size.value ? 'text-white' : 'text-gray-600'
                          }`}>
                            {size.value.split('-')[0]}
                          </span>
                        </div>
                        <div className="text-center">
                          <span className={`font-semibold block ${
                            selectedSize === size.value ? 'text-blue-600' : 'text-gray-700'
                          }`}>
                            {size.label}
                          </span>
                          <span className="text-sm text-gray-500">
                            {size.description}
                          </span>
                        </div>
                      </div>
                      {selectedSize === size.value && (
                        <div className="absolute top-3 right-3">
                          <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          </div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* NEW: Age Input */}
              <div>
                <label htmlFor="pet-age" className="block text-sm font-medium text-gray-700 mb-4">
                  How old is {petName || `your ${petType.toLowerCase()}`}?
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Calendar className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="pet-age"
                    type="text"
                    value={age}
                    onChange={handleAgeChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                    placeholder="e.g., 2 years, 6 months, 1-2 years"
                  />
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  You can enter specific ages (e.g., "2 years") or ranges (e.g., "2-5 months")
                </p>
              </div>

              <button
                type="button"
                onClick={handleNext}
                disabled={!selectedSize || !age.trim()}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Size Guide */}
            <div className="mt-6 bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">Size Guide</h3>
              <div className="text-sm text-gray-600 space-y-1">
                <div className="flex justify-between">
                  <span>Very Small (0-7 kg):</span>
                  <span>Chihuahua, Yorkshire Terrier</span>
                </div>
                <div className="flex justify-between">
                  <span>Small (8-18 kg):</span>
                  <span>Beagle, Cocker Spaniel</span>
                </div>
                <div className="flex justify-between">
                  <span>Medium (19-45 kg):</span>
                  <span>Golden Retriever, Labrador</span>
                </div>
                <div className="flex justify-between">
                  <span>Large (45-100 kg):</span>
                  <span>German Shepherd, Great Dane</span>
                </div>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 4 of 6</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '67%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}