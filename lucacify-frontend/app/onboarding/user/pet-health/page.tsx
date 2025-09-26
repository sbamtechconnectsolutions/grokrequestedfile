'use client'

import { ChevronLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function PetHealthScreen() {
  const router = useRouter()
  const [healthIssueSelection, setHealthIssueSelection] = useState<string | null>(null)
  const [petType, setPetType] = useState('pet')

  useEffect(() => {
    const type = localStorage.getItem('selectedPetType') || 'pet'
    setPetType(type)
  }, [])

  const handleSelection = (value: string) => {
    setHealthIssueSelection(value)
    localStorage.setItem('petHasHealthIssues', value)

    setTimeout(() => {
      if (value === 'yes') {
        router.push('/onboarding/user/pet-health-details')
      } else {
        router.push('/onboarding/user/pet-allergies')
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
              <span className="text-3xl">🏥</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Health Assessment</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Understanding your {petType}'s current health status helps us provide 
              better care recommendations and connect you with appropriate resources.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">We're here to help with:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Chronic condition management</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Preventive care reminders</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Specialized care resources</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Health tracking tools</span>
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
            className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200"
            onClick={() => router.back()}
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm">🏥</span>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🏥</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Health Assessment
              </h1>
              <p className="text-gray-600">
                Does your <span className="capitalize text-blue-600">{petType}</span> have any current health issues?
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                <span className="capitalize text-blue-600">{petType}</span> Health Status
              </h1>
              <p className="text-gray-600 text-lg">
                Let us know about any existing health conditions or concerns
              </p>
            </div>

            {/* Health Selection */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-4">
                  Current Health Status
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    onClick={() => handleSelection('no')}
                    className={`relative p-6 rounded-lg border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 ${
                      healthIssueSelection === 'no'
                        ? 'border-green-500 bg-green-50 shadow-md'
                        : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        healthIssueSelection === 'no' ? 'bg-green-500' : 'bg-gray-200'
                      }`}>
                        <span className={`text-xl ${
                          healthIssueSelection === 'no' ? 'text-white' : 'text-gray-600'
                        }`}>✓</span>
                      </div>
                      <div className="text-center">
                        <span className={`font-semibold block ${
                          healthIssueSelection === 'no' ? 'text-green-600' : 'text-gray-700'
                        }`}>
                          No Health Issues
                        </span>
                        <span className="text-sm text-gray-500 mt-1 block">
                          My {petType} is healthy
                        </span>
                      </div>
                    </div>
                    {healthIssueSelection === 'no' && (
                      <div className="absolute top-3 right-3">
                        <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                    )}
                  </button>

                  <button
                    onClick={() => handleSelection('yes')}
                    className={`relative p-6 rounded-lg border-2 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 ${
                      healthIssueSelection === 'yes'
                        ? 'border-orange-500 bg-orange-50 shadow-md'
                        : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        healthIssueSelection === 'yes' ? 'bg-orange-500' : 'bg-gray-200'
                      }`}>
                        <span className={`text-xl ${
                          healthIssueSelection === 'yes' ? 'text-white' : 'text-gray-600'
                        }`}>⚠</span>
                      </div>
                      <div className="text-center">
                        <span className={`font-semibold block ${
                          healthIssueSelection === 'yes' ? 'text-orange-600' : 'text-gray-700'
                        }`}>
                          Has Health Issues
                        </span>
                        <span className="text-sm text-gray-500 mt-1 block">
                          My {petType} needs special care
                        </span>
                      </div>
                    </div>
                    {healthIssueSelection === 'yes' && (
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
                    <p className="font-medium mb-1">Don't worry!</p>
                    <p>Whether your {petType} has health issues or not, we'll help you provide the best possible care with personalized recommendations and resources.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 5 of 6</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '83%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}