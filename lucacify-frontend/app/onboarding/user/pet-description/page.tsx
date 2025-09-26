'use client'

import { ChevronLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function PetDescriptionScreen() {
  const router = useRouter()
  const [description, setDescription] = useState('')
  const [petType, setPetType] = useState('pet')
  const maxLength = 2000

  useEffect(() => {
    const storedType = localStorage.getItem('selectedPetType') || 'pet'
    setPetType(storedType)
  }, [])

  const handleNext = () => {
    if (description.trim().length === 0) return
    localStorage.setItem('petDescription', description.trim())
    router.push('/onboarding/user/pet-picture')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-2xl">🐾</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Tell Your Pet's Story</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Share what makes your {petType} special. Every detail helps us understand 
              and care for your beloved companion better.
            </p>
          </div>
          <div className="space-y-4 text-left">
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-white rounded-full"></div>
              <span className="text-blue-100">Describe their personality</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-white rounded-full"></div>
              <span className="text-blue-100">Share their favorite activities</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-2 h-2 bg-white rounded-full"></div>
              <span className="text-blue-100">Mention special needs or habits</span>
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
              <span className="text-white text-sm">🐾</span>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Tell us about your <span className="capitalize text-blue-600">{petType}</span>
              </h1>
              <p className="text-gray-600">
                Share what makes your {petType} unique and special
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                Describe Your <span className="capitalize text-blue-600">{petType}</span>
              </h1>
              <p className="text-gray-600 text-lg">
                Help us get to know your furry friend better by sharing their story
              </p>
            </div>

            {/* Form */}
            <div className="space-y-6">
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                  Pet Description
                </label>
                <div className="relative">
                  <textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={maxLength}
                    placeholder="Tell us about your pet's personality, favorite activities, special needs, or anything else that makes them unique..."
                    className="w-full h-32 sm:h-40 lg:h-48 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-gray-900 placeholder-gray-500 transition-colors duration-200"
                  />
                  <div className="absolute bottom-3 right-3 text-xs text-gray-400">
                    {description.length}/{maxLength}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                disabled={description.trim().length === 0}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Help Text */}
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                This information helps us provide better care recommendations
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}