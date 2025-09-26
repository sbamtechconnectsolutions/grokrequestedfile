'use client'

import { ChevronLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function PetHealthDetailsScreen() {
  const router = useRouter()
  const [petType, setPetType] = useState('pet')
  const [form, setForm] = useState({
    condition: '',
    medication: '',
    treatment: '',
  })

  useEffect(() => {
    const type = localStorage.getItem('selectedPetType') || 'pet'
    setPetType(type)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = () => {
    localStorage.setItem('petHealthDetails', JSON.stringify(form))
    router.push('/onboarding/user/pet-allergies')
  }

  const isFormValid = form.condition.trim() !== '' || form.medication.trim() !== '' || form.treatment.trim() !== ''

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">📋</span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Health Details</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Providing detailed health information helps us create a comprehensive 
              care profile for your {petType} and ensures better health management.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">This information helps with:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Medication reminders</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Treatment tracking</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Vet appointment preparation</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Emergency care information</span>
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
              <span className="text-white text-sm">📋</span>
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📋</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Health Details
              </h1>
              <p className="text-gray-600">
                Tell us about your <span className="capitalize text-blue-600">{petType}</span>'s specific health needs
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                <span className="capitalize text-blue-600">{petType}</span> Health Details
              </h1>
              <p className="text-gray-600 text-lg">
                Please provide information about your pet's health condition
              </p>
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start space-x-3">
                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white text-xs">i</span>
                </div>
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">Optional but helpful</p>
                  <p>Fill in any fields that apply. This information helps us provide better care recommendations and reminders.</p>
                </div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="space-y-6">
              <div>
                <label htmlFor="condition" className="block text-sm font-medium text-gray-700 mb-2">
                  Health Condition
                </label>
                <input
                  id="condition"
                  name="condition"
                  type="text"
                  value={form.condition}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500"
                  placeholder="e.g., Arthritis, Diabetes, Hip Dysplasia"
                />
              </div>

              <div>
                <label htmlFor="medication" className="block text-sm font-medium text-gray-700 mb-2">
                  Current Medication
                </label>
                <input
                  id="medication"
                  name="medication"
                  type="text"
                  value={form.medication}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 text-gray-900 placeholder-gray-500"
                  placeholder="e.g., Rimadyl, Insulin, Gabapentin"
                />
              </div>

              <div>
                <label htmlFor="treatment" className="block text-sm font-medium text-gray-700 mb-2">
                  Treatment Instructions
                </label>
                <textarea
                  id="treatment"
                  name="treatment"
                  rows={3}
                  value={form.treatment}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none transition-colors duration-200 text-gray-900 placeholder-gray-500"
                  placeholder="e.g., Twice daily with food, Physical therapy exercises, Special diet requirements"
                />
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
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