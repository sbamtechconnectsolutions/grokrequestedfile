'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'

export default function PetNameScreen() {
  const router = useRouter()
  const [petType, setPetType] = useState('Pet')
  const [petName, setPetName] = useState('')

  useEffect(() => {
    const type = localStorage.getItem('selectedPetType') || 'Pet'
    setPetType(type)
  }, [])

  const handleNext = () => {
    if (!petName.trim()) return
    localStorage.setItem('petName', petName.trim())
    router.push('/onboarding/user/pet-gender')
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
            <h2 className="text-3xl font-bold mb-4">What's Your {petType}'s Name?</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Give your beloved companion a name that reflects their unique personality 
              and creates a personal connection in our care platform.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Why we ask for a name:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Personalized care recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Customized reminders and alerts</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Better user experience</span>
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
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">
                  {petType.toLowerCase() === 'dog' ? '🐕' : 
                   petType.toLowerCase() === 'cat' ? '🐱' : '🐾'}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                What's your <span className="capitalize text-blue-600">{petType}</span>'s name?
              </h1>
              <p className="text-gray-600">
                This helps us personalize your experience
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                Name Your <span className="capitalize text-blue-600">{petType}</span>
              </h1>
              <p className="text-gray-600 text-lg">
                Enter your pet's name to create a personalized profile
              </p>
            </div>

            {/* Name Input Form */}
            <div className="space-y-6">
              <div>
                <label htmlFor="petName" className="block text-sm font-medium text-gray-700 mb-2">
                  Pet Name
                </label>
                <div className="relative">
                  <input
                    id="petName"
                    type="text"
                    placeholder="Enter your pet's name"
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    className="w-full px-4 py-4 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500"
                    maxLength={50}
                  />
                  <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                    <span className="text-2xl">
                      {petType.toLowerCase() === 'dog' ? '🐕' : 
                       petType.toLowerCase() === 'cat' ? '🐱' : '🐾'}
                    </span>
                  </div>
                </div>
                {petName.length > 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    {petName.length}/50 characters
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={!petName.trim()}
                onClick={handleNext}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Example Names */}
            <div className="mt-6">
              <p className="text-sm text-gray-500 mb-2">Popular {petType.toLowerCase()} names:</p>
              <div className="flex flex-wrap gap-2">
                {petType.toLowerCase() === 'dog' ? (
                  <>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Buddy</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Luna</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Max</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Bella</span>
                  </>
                ) : petType.toLowerCase() === 'cat' ? (
                  <>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Whiskers</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Luna</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Oliver</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Chloe</span>
                  </>
                ) : (
                  <>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Buddy</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Luna</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Charlie</span>
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">Mia</span>
                  </>
                )}
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 2 of 6</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '33%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}