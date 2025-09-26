'use client'

import React, { useEffect, useState } from 'react'
import { CheckCircle2, Sparkles, Trophy, Star, Heart } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function KycCompleteScreen() {
  const [petType, setPetType] = useState('pet')
  const router = useRouter()

  useEffect(() => {
    const storedType = localStorage.getItem('selectedPetType')
    setPetType(storedType || 'pet')
  }, [])

  const handleContinue = () => {
    router.push('/dashboard/user') // Final route after successful onboarding
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6 relative">
              <Trophy className="h-12 w-12 text-white" />
              <div className="absolute -top-2 -right-2">
                <Star className="h-8 w-8 text-yellow-300 fill-current" />
              </div>
            </div>
            <h2 className="text-4xl font-bold mb-4">Congratulations!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              You've successfully completed your {petType}'s profile setup! 
              Your furry friend is now ready to receive personalized care and attention.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">What's next:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <Heart className="h-4 w-4 text-red-300" />
                <span>Explore personalized recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-yellow-300" />
                <span>Connect with local pet services</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 text-green-300" />
                <span>Track your pet's health and activities</span>
              </div>
              <div className="flex items-center space-x-2">
                <Trophy className="h-4 w-4 text-yellow-300" />
                <span>Join our community of pet parents</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Success Content */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 lg:p-12">
        <div className="max-w-md mx-auto w-full text-center">
          {/* Success Animation */}
          <div className="mb-8 relative">
            <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 relative animate-pulse">
              <CheckCircle2 className="h-16 w-16 text-green-600" strokeWidth={2} />
              <div className="absolute -top-2 -right-2">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
              </div>
            </div>
            
            {/* Celebration Icons */}
            <div className="absolute inset-0 pointer-events-none">
              <Star className="absolute top-4 left-8 h-6 w-6 text-yellow-400 fill-current animate-bounce" style={{animationDelay: '0.5s'}} />
              <Heart className="absolute top-8 right-12 h-5 w-5 text-red-400 fill-current animate-bounce" style={{animationDelay: '1s'}} />
              <Sparkles className="absolute bottom-12 left-12 h-4 w-4 text-blue-400 animate-bounce" style={{animationDelay: '1.5s'}} />
              <Trophy className="absolute bottom-8 right-8 h-5 w-5 text-yellow-500 animate-bounce" style={{animationDelay: '2s'}} />
            </div>
          </div>

          {/* Success Message */}
          <div className="mb-8">
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Profile Complete!
            </h1>
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 mb-6">
              <div className="flex items-center justify-center mb-4">
                <div className="text-4xl mr-2">🎉</div>
                <div className="text-4xl">🐾</div>
              </div>
              <p className="text-gray-700 text-lg leading-relaxed">
                Yaay, you've completed your <span className="capitalize font-semibold text-blue-600">{petType}</span>'s profile successfully — now let's get started!
              </p>
            </div>
          </div>

          {/* Mobile Benefits */}
          <div className="lg:hidden mb-8 bg-blue-50 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-3">What's available now:</h3>
            <div className="grid grid-cols-2 gap-3 text-sm text-blue-700">
              <div className="flex items-center space-x-2">
                <Heart className="h-4 w-4 text-red-500" />
                <span>Care recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-yellow-500" />
                <span>Local services</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <span>Health tracking</span>
              </div>
              <div className="flex items-center space-x-2">
                <Trophy className="h-4 w-4 text-yellow-500" />
                <span>Community access</span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <button
            onClick={handleContinue}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
          >
            <span>Go to Dashboard</span>
            <Sparkles className="h-5 w-5 ml-2 group-hover:animate-spin" />
          </button>

          {/* Completion Badge */}
          <div className="mt-8 inline-flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Setup Complete
          </div>
        </div>
      </div>
    </div>
  )
}