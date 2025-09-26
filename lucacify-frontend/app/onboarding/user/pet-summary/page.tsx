'use client'
import React, { useState, useEffect } from 'react'
import { ChevronLeft, Loader, Camera, Heart, AlertCircle, Check, User, Calendar, Ruler, Activity } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function PetSummaryScreen() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [petData, setPetData] = useState<any>(null)

  useEffect(() => {
    // Collect all pet data from localStorage
    const collectPetData = () => {
      const allergiesDetails = localStorage.getItem('petAllergiesDetails')
      let allergies = []
      try {
        // FIXED: Properly parse allergies and normalize the structure
        const parsedAllergies = allergiesDetails ? JSON.parse(allergiesDetails) : []
        
        // Normalize allergy structure to match what backend expects
        allergies = Array.isArray(parsedAllergies) ? parsedAllergies.map(allergy => {
          // Handle different allergy data structures
          if (typeof allergy === 'object') {
            return {
              type: allergy.type || allergy.name || 'Unknown',
              severity: allergy.severity || 'mild',
              symptoms: Array.isArray(allergy.symptoms) ? allergy.symptoms : [],
              notes: allergy.notes || allergy.drug_administered || allergy.prescription || ''
            }
          }
          return allergy
        }) : []
        
        console.log('Normalized allergies:', allergies) // Debug log
      } catch (e) {
        console.error('Error parsing allergies:', e)
        allergies = []
      }

      return {
        name: localStorage.getItem('selectedPetName') || localStorage.getItem('petName') || '',
        type: localStorage.getItem('selectedPetType') || localStorage.getItem('petType') || '',
        gender: localStorage.getItem('petGender') || localStorage.getItem('selectedGender') || '',
        size: localStorage.getItem('petSize') || localStorage.getItem('selectedSize') || '',
        age: localStorage.getItem('petAge') || localStorage.getItem('selectedAge') || '',
        breed: localStorage.getItem('petBreed') || localStorage.getItem('selectedBreed') || '',
        description: localStorage.getItem('petDescription') || '',
        image_url: localStorage.getItem('petImageUrl') || localStorage.getItem('selectedImage') || '',
        has_health_issues: localStorage.getItem('petHasHealthIssues') === 'yes',
        has_allergies: localStorage.getItem('petHasAllergies') === 'yes',
        allergies: allergies
      }
    }

    setPetData(collectPetData())
  }, [])

  const handleConfirmAndRegister = async () => {
    setLoading(true)
    setError('')
    
    try {
      // Validate required fields
      if (!petData.name || !petData.type) {
        setError('Pet name and type are required')
        setLoading(false)
        return
      }

      // Get token
      const token = localStorage.getItem('lucacify-token') || localStorage.getItem('token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      // FIXED: Direct API call instead of using petApi to avoid double stringification
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      // Prepare the data for backend - ensuring allergies are properly structured
      const backendData = {
        name: petData.name,
        type: petData.type,
        breed: petData.breed,
        gender: petData.gender,
        age: petData.age ? {
          years: parseInt(petData.age) || 0,
          months: 0
        } : { years: 0, months: 0 },
        weight: petData.size ? {
          value: parseFloat(petData.size) || 0,
          unit: 'kg'
        } : { value: 0, unit: 'kg' },
        description: petData.description,
        images: petData.image_url ? [{
          url: petData.image_url,
          isMain: true,
          uploadedAt: new Date().toISOString()
        }] : [],
        healthInfo: {
          hasHealthIssues: petData.has_health_issues,
          hasAllergies: petData.has_allergies,
          allergies: petData.allergies || [] // FIXED: Send as array, not stringified
        },
        status: 'active',
        isCompleted: true
      }

      console.log('Sending pet data to backend:', backendData) // Debug log

      const response = await fetch(`${apiUrl}/api/pets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(backendData) // FIXED: Only stringify the entire object once
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP ${response.status}: Failed to save pet`)
      }

      const result = await response.json()
      console.log('Pet saved successfully:', result)

      // Clear pet data from localStorage after successful submission
      const petKeys = [
        'selectedPetName', 'selectedPetType', 'petGender', 'petSize', 
        'petAge', 'petBreed', 'petDescription', 'petImageUrl', 
        'petHasHealthIssues', 'petHasAllergies', 'petAllergiesDetails',
        'petName', 'petType', 'selectedGender', 'selectedSize',
        'selectedAge', 'selectedBreed', 'selectedImage'
      ]
      petKeys.forEach(key => localStorage.removeItem(key))

      // Store the pet ID for future reference
      if (result.pet?.id || result.pet?._id) {
        localStorage.setItem('userPetId', (result.pet.id || result.pet._id).toString())
      }

      // Redirect to success/dashboard page
      router.push('/onboarding/user/kyc-complete')
      
    } catch (err: any) {
      console.error('Failed to save pet data:', err)
      setError(err.message || 'Failed to save pet information. Please try again.')
      setLoading(false)
    }
  }

  if (!petData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading pet information...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Almost Done!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Review your pet's profile to make sure everything looks perfect. 
              Once confirmed, your furry friend will be registered in our system.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">What happens next:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Complete pet profile setup</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Access personalized dashboard</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Start receiving care reminders</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Connect with pet community</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Summary */}
      <div className="w-full lg:w-1/2 flex flex-col">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between p-6 lg:p-8">
          <button 
            onClick={() => router.back()} 
            className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200"
            disabled={loading}
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <Check className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 px-6 lg:px-12 pb-8 overflow-y-auto">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Review & Confirm</h1>
              <p className="text-gray-600">
                Check your pet's information before completing registration
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Pet Profile Summary</h1>
              <p className="text-gray-600 text-lg">
                Review all the information before finalizing your pet's profile
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Pet Profile Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-6">
              {/* Pet Header */}
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-8 text-white">
                <div className="flex flex-col items-center text-center">
                  {petData.image_url ? (
                    <img 
                      src={petData.image_url} 
                      alt={petData.name}
                      className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg mb-4"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center border-4 border-white shadow-lg mb-4">
                      <Camera className="h-8 w-8 text-white" />
                    </div>
                  )}
                  <h2 className="text-2xl font-bold mb-1">
                    {petData.name || 'Unnamed Pet'}
                  </h2>
                  <p className="text-blue-100">
                    {petData.breed && `${petData.breed} • `}{petData.type}
                  </p>
                </div>
              </div>

              {/* Pet Details */}
              <div className="p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <User className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Gender</p>
                        <p className="font-semibold capitalize">{petData.gender || 'Not specified'}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Calendar className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Age</p>
                        <p className="font-semibold">{petData.age || 'Not specified'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Ruler className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Size</p>
                        <p className="font-semibold">{petData.size ? `${petData.size} kg` : 'Not specified'}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <Activity className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Health Issues</p>
                        <p className={`font-semibold ${petData.has_health_issues ? 'text-orange-600' : 'text-green-600'}`}>
                          {petData.has_health_issues ? 'Yes' : 'No'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {petData.description && (
                  <div className="mt-6 pt-6 border-t border-gray-100">
                    <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                    <p className="text-gray-700 text-sm leading-relaxed">{petData.description}</p>
                  </div>
                )}

                {/* FIXED: Allergies Display - Updated to match both data structures */}
                <div className="mt-6 pt-6 border-t border-gray-100">
                  <h3 className="font-semibold text-gray-900 mb-3">Allergies</h3>
                  {petData.has_allergies && petData.allergies && petData.allergies.length > 0 ? (
                    <div className="space-y-3">
                      {petData.allergies.map((allergy: any, index: number) => (
                        <div key={index} className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                          <h4 className="font-semibold text-orange-800 mb-1">
                            {allergy.type || allergy.name || 'Unknown Allergy'}
                          </h4>
                          {allergy.severity && (
                            <p className="text-sm text-orange-700 mb-1">
                              <span className="font-medium">Severity:</span> {allergy.severity}
                            </p>
                          )}
                          {(allergy.notes || allergy.drug_administered) && (
                            <p className="text-sm text-orange-700">
                              <span className="font-medium">Notes:</span> {allergy.notes || allergy.drug_administered}
                            </p>
                          )}
                          {allergy.prescription && (
                            <p className="text-sm text-orange-700">
                              <span className="font-medium">Prescription:</span> {allergy.prescription}
                            </p>
                          )}
                          {allergy.symptoms && Array.isArray(allergy.symptoms) && allergy.symptoms.length > 0 && (
                            <p className="text-sm text-orange-700">
                              <span className="font-medium">Symptoms:</span> {allergy.symptoms.join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2 text-green-600">
                      <Heart className="h-5 w-5" />
                      <span className="font-medium">No known allergies</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Confirm Button */}
            <button
              onClick={handleConfirmAndRegister}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center"
            >
              {loading ? (
                <>
                  <Loader className="h-5 w-5 animate-spin mr-2" />
                  Registering Pet...
                </>
              ) : (
                'Complete Registration'
              )}
            </button>

            {/* Final Step Indicator */}
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500 mb-2">Final Step</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-500 h-2 rounded-full" style={{ width: '100%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}