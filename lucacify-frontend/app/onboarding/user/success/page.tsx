'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { CheckCircle2, ArrowRight, Home, Sparkles } from 'lucide-react'

export default function AccountSuccessScreen() {
  const router = useRouter()
  const searchParams = useSearchParams()

  useEffect(() => {
    const token = searchParams.get('token') || localStorage.getItem('lucacify-token')
    if (!token) {
      router.push('/onboarding/user') // Redirect if no auth token
    } else {
      localStorage.setItem('lucacify-token', token)
    }
  }, [router, searchParams])

  const goToPetOnboarding = () => {
    router.push('/onboarding/user/pet-type')
  }

  const skipToDashboard = () => {
    router.push('/dashboard/user')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sparkles className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Welcome to Our Community!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Your account is now active and ready to go. Join thousands of pet parents 
              who trust us to help care for their beloved companions.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">What's available for you:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Personalized pet care recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Connect with local pet services</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Health tracking and reminders</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Community of fellow pet parents</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Success Content */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center p-6 lg:p-12">
        <div className="max-w-md mx-auto w-full text-center">
          {/* Success Icon */}
          <div className="mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="h-12 w-12 text-green-600" strokeWidth={1.5} />
            </div>
            <div className="flex justify-center">
              <span className="text-4xl">🎉</span>
            </div>
          </div>

          {/* Success Message */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Account Created Successfully!
            </h1>
            <p className="text-gray-600 text-lg leading-relaxed">
              Welcome to our pet care community! Your account is now active and you're ready to 
              explore a world of pet services and connect with fellow pet parents.
            </p>
          </div>

          {/* Mobile Benefits */}
          <div className="lg:hidden mb-8 bg-blue-50 rounded-lg p-6">
            <h3 className="font-semibold text-blue-900 mb-3">What's available for you:</h3>
            <div className="space-y-2 text-sm text-blue-700">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                <span>Personalized pet care recommendations</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                <span>Connect with local pet services</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                <span>Health tracking and reminders</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={goToPetOnboarding}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center group"
            >
              <span>Let's get to know your pet</span>
              <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
            </button>
            
            <button
              type="button"
              onClick={skipToDashboard}
              className="w-full border border-gray-300 hover:border-gray-400 hover:bg-gray-50 text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 flex items-center justify-center"
            >
              <Home className="h-4 w-4 mr-2" />
              <span>Skip and go to dashboard</span>
            </button>
          </div>

          {/* Additional Info */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              You can always add your pet information later from your dashboard settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}