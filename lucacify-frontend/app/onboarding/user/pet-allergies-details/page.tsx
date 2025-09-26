'use client'

import React, { useState, useEffect } from 'react'
import { ChevronLeft, Plus, X, AlertTriangle } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface Allergy {
  name: string;
  drug_administered: string;
  prescription: string;
  type?: string;
  severity?: string;
  symptoms?: string[];
  notes?: string;
}

export default function PetAllergyDetailsScreen() {
  const router = useRouter()
  const [petType, setPetType] = useState('pet')
  const [allergies, setAllergies] = useState<Allergy[]>([
    {
      name: '',
      drug_administered: '',
      prescription: '',
    }
  ])

  useEffect(() => {
    const stored = localStorage.getItem('selectedPetType') || 'pet'
    setPetType(stored)

    // Load existing allergy data if any
    const existingAllergies = localStorage.getItem('petAllergiesDetails')
    if (existingAllergies) {
      try {
        const parsed = JSON.parse(existingAllergies)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAllergies(parsed)
        }
      } catch (e) {
        console.error('Failed to parse existing allergies:', e)
      }
    }
  }, [])

  const handleInputChange = (index: number, field: string, value: string) => {
    const updatedAllergies = [...allergies]
    updatedAllergies[index] = { ...updatedAllergies[index], [field]: value }
    setAllergies(updatedAllergies)
  }

  const addAllergy = () => {
    setAllergies([...allergies, { name: '', drug_administered: '', prescription: '' }])
  }

  const removeAllergy = (index: number) => {
    if (allergies.length > 1) {
      const updatedAllergies = allergies.filter((_, i) => i !== index)
      setAllergies(updatedAllergies)
    }
  }

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault()

    // Filter out empty allergies (where name is empty)
    const validAllergies = allergies.filter(allergy => allergy.name.trim() !== '')

    if (validAllergies.length === 0) {
      alert('Please add at least one allergy or go back to select "No" for allergies.')
      return
    }

    // FIXED: Transform data for backend compatibility - no double stringification
    const formattedAllergies = validAllergies.map(allergy => ({
      type: allergy.name.trim(),
      severity: 'mild',
      symptoms: [],
      notes: [
        allergy.drug_administered && `Medication: ${allergy.drug_administered.trim()}`,
        allergy.prescription && `Prescription: ${allergy.prescription.trim()}`
      ].filter(Boolean).join('. ')
    }))

    // FIXED: Store as proper JSON array (not stringified again)
    localStorage.setItem('petAllergiesDetails', JSON.stringify(formattedAllergies))
    
    console.log('Storing allergies:', formattedAllergies)

    // Go to summary page
    router.push('/onboarding/user/pet-summary')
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
            <h2 className="text-3xl font-bold mb-4">Allergy Details</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Detailed allergy information helps veterinarians and care providers ensure 
              your {petType}'s safety during treatments and procedures.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Important to include:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Specific allergen names</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Current medications used</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Dosage and frequency details</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Emergency contact information</span>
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

        {/* Content */}
        <div className="flex-1 px-6 lg:px-12 pb-8 overflow-y-auto">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-6">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                <span className="capitalize text-blue-600">{petType}</span>'s Allergies
              </h1>
              <p className="text-gray-600">
                Add details about each known allergy
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                <span className="capitalize text-blue-600">{petType}</span> Allergy Details
              </h1>
              <p className="text-gray-600 text-lg">
                Please provide information about each known allergy
              </p>
            </div>

            {/* Allergies List */}
            <div className="space-y-6">
              {allergies.map((allergy, index) => (
                <div key={index} className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 space-y-4">
                  
                  {/* Header with remove button */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold text-sm">{index + 1}</span>
                      </div>
                      <h3 className="font-semibold text-gray-800">
                        Allergy {index + 1}
                      </h3>
                    </div>
                    {allergies.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAllergy(index)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors duration-200"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>

                  {/* Allergy Name */}
                  <div>
                    <label htmlFor={`allergy-name-${index}`} className="block text-sm font-medium text-gray-700 mb-2">
                      Allergy name *
                    </label>
                    <input
                      id={`allergy-name-${index}`}
                      type="text"
                      value={allergy.name}
                      onChange={(e) => handleInputChange(index, 'name', e.target.value)}
                      required
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                      placeholder="e.g., Pollen, Chicken, Dust mites"
                    />
                  </div>

                  {/* Drug Administered */}
                  <div>
                    <label htmlFor={`drug-administered-${index}`} className="block text-sm font-medium text-gray-700 mb-2">
                      Drug administered (optional)
                    </label>
                    <input
                      id={`drug-administered-${index}`}
                      type="text"
                      value={allergy.drug_administered}
                      onChange={(e) => handleInputChange(index, 'drug_administered', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                      placeholder="e.g., Antihistamines, Benadryl"
                    />
                  </div>

                  {/* Drug Prescription */}
                  <div>
                    <label htmlFor={`prescription-${index}`} className="block text-sm font-medium text-gray-700 mb-2">
                      Prescription details (optional)
                    </label>
                    <input
                      id={`prescription-${index}`}
                      type="text"
                      value={allergy.prescription}
                      onChange={(e) => handleInputChange(index, 'prescription', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                      placeholder="e.g., 1 tablet daily, As needed"
                    />
                  </div>
                </div>
              ))}

              {/* Add Another Allergy */}
              <button
                type="button"
                onClick={addAllergy}
                className="w-full py-4 border-2 border-dashed border-gray-300 text-gray-600 rounded-lg hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 flex items-center justify-center space-x-3"
              >
                <Plus className="h-5 w-5" />
                <span className="font-medium">Add another allergy</span>
              </button>

              {/* Next Button */}
              <button
                type="submit"
                onClick={handleNext}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Continue
              </button>
            </div>

            {/* Help Text */}
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-white text-xs">!</span>
                </div>
                <div className="text-sm text-blue-800">
                  <p className="font-medium mb-1">Helpful Tip</p>
                  <p>Add all known allergies to help veterinarians and service providers take better care of your pet during treatments and procedures.</p>
                </div>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500 mb-2">Final Details</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-orange-500 h-2 rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}