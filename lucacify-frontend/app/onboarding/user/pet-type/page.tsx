'use client'

import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'

const petTypes = [
  { name: 'Dog', image: 'https://placehold.co/100x100/A8E6CF/333333?text=Dog' },
  { name: 'Cat', image: 'https://placehold.co/100x100/FFD3B6/333333?text=Cat' },
  { name: 'Monkey', image: 'https://placehold.co/100x100/D9AD7C/333333?text=Monkey' },
  { name: 'Squirrel', image: 'https://placehold.co/100x100/CFCFCF/333333?text=Squirrel' },
  { name: 'Parrot', image: 'https://placehold.co/100x100/8DEEEE/333333?text=Parrot' },
  { name: 'Bird', image: 'https://placehold.co/100x100/FFD700/333333?text=Bird' },
  { name: 'Rabbit', image: 'https://placehold.co/100x100/F4C2C2/333333?text=Rabbit' },
]

export default function PetTypeScreen() {
  const [selectedPet, setSelectedPet] = useState('')
  const router = useRouter()

  const handleNext = () => {
    if (selectedPet) {
      localStorage.setItem('selectedPetType', selectedPet)
      router.push('/onboarding/user/pet-name')
    }
  }

  return (
    <div className="min-h-screen w-full bg-gray-50">
      <div className="max-w-7xl mx-auto p-4 md:p-8">
        {/* Mobile Layout */}
        <div className="flex flex-col lg:hidden">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-blue-600 mb-2">🐾 Lucacify</h2>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Pet Type</h1>
            <p className="text-gray-600">Select the type of pet you'd like to register</p>
          </div>

          {/* Pet Selection Cards - Mobile */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <div className="grid grid-cols-2 gap-4 mb-6">
              {petTypes.map(pet => {
                const isSelected = selectedPet === pet.name
                return (
                  <button
                    key={pet.name}
                    onClick={() => setSelectedPet(pet.name)}
                    className={`flex flex-col items-center p-4 rounded-lg border-2 transition-all duration-200 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 shadow-md transform scale-105'
                        : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-25 hover:shadow-sm'
                    }`}
                  >
                    <img
                      src={pet.image}
                      alt={pet.name}
                      className="w-12 h-12 rounded-full object-cover mb-2"
                    />
                    <span className={`font-medium text-center text-sm ${
                      isSelected ? 'text-blue-700' : 'text-gray-700'
                    }`}>
                      {pet.name}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Next Button - Mobile */}
            <div className="flex justify-center">
              <button
                type="button"
                disabled={!selectedPet}
                onClick={handleNext}
                className={`w-full max-w-xs px-6 py-3 rounded-lg font-medium transition-colors ${
                  selectedPet
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>

                      {/* Images Section - Mobile (Bottom) */}
          <div className="space-y-8">
            <div className="bg-white rounded-xl shadow-lg border border-blue-100 p-6">
              <img 
                src="/dogs.png" 
                alt="Dogs Collection" 
                className="w-full h-auto object-contain drop-shadow-lg rounded-xl cursor-pointer hover:scale-105 transition-transform duration-300"
                onClick={() => window.open('/dogs.png', '_blank')}
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDQwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMzMzMzMzIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmaWxsPSIjRkZGRkZGIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjI0Ij5Eb2dzIENvbGxlY3Rpb248L3RleHQ+Cjwvc3ZnPgo='
                }}
              />
              <div className="text-center mt-4">
                <h3 className="text-lg font-bold text-blue-700 mb-2">Dog Breeds Gallery</h3>
                <p className="text-blue-600 text-sm">Tap to expand and explore different dog breeds</p>
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-lg border border-blue-100 p-6">
              <img 
                src="/gallery.png" 
                alt="Pet Gallery" 
                className="w-full h-auto object-contain drop-shadow-lg rounded-xl cursor-pointer hover:scale-105 transition-transform duration-300"
                onClick={() => window.open('/gallery.png', '_blank')}
                onError={(e) => {
                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDQwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMzMzMzMzIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTU4IiBmaWxsPSIjRkZGRkZGIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjI0Ij5QZXQgR2FsbGVyeTwvdGV4dD4KPHN2Zz4K'
                }}
              />
              <div className="text-center mt-4">
                <h3 className="text-lg font-bold text-blue-700 mb-2">Pet Gallery</h3>
                <p className="text-blue-600 text-sm">Tap to expand and view our complete pet collection</p>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Layout */}
        <div className="hidden lg:flex lg:min-h-screen">
          <div className="w-full flex items-start gap-12 pt-12">
            {/* Left Side - Pet Selection Cards */}
            <div className="w-1/2">
              <div className="text-center mb-8">
                <h2 className="text-4xl font-bold text-blue-600 mb-4">🐾 Lucacify</h2>
                <h1 className="text-3xl font-bold text-gray-900 mb-3">Choose Your Pet Type</h1>
                <p className="text-lg text-gray-600">Select the type of pet you'd like to register and manage</p>
              </div>

              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
                <div className="grid grid-cols-2 gap-6 mb-8">
                  {petTypes.map(pet => {
                    const isSelected = selectedPet === pet.name
                    return (
                      <button
                        key={pet.name}
                        onClick={() => setSelectedPet(pet.name)}
                        className={`flex flex-col items-center p-6 rounded-lg border-2 transition-all duration-200 ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50 shadow-md transform scale-105'
                            : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-25 hover:shadow-sm'
                        }`}
                      >
                        <img
                          src={pet.image}
                          alt={pet.name}
                          className="w-16 h-16 rounded-full object-cover mb-3"
                        />
                        <span className={`font-medium text-center ${
                          isSelected ? 'text-blue-700' : 'text-gray-700'
                        }`}>
                          {pet.name}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Next Button - Desktop */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    disabled={!selectedPet}
                    onClick={handleNext}
                    className={`px-12 py-4 rounded-lg font-medium text-lg transition-colors ${
                      selectedPet
                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>

            {/* Right Side - Full Images */}
            <div className="w-1/2 space-y-8">
              <div className="bg-white rounded-xl shadow-lg border border-blue-100 p-8 hover:shadow-xl transition-shadow duration-300">
                <img 
                  src="/dogs.png" 
                  alt="Dogs Collection" 
                  className="w-full h-auto object-contain drop-shadow-xl rounded-xl cursor-pointer hover:scale-105 transition-transform duration-300"
                  onClick={() => window.open('/dogs.png', '_blank')}
                  onError={(e) => {
                    e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDUwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI1MDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzMzMzMzIi8+Cjx0ZXh0IHg9IjI1MCIgeT0iMjEwIiBmaWxsPSIjRkZGRkZGIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjI4Ij5Eb2dzIENvbGxlY3Rpb248L3RleHQ+Cjwvc3ZnPgo='
                  }}
                />
                <div className="text-center mt-6">
                  <h3 className="text-xl font-bold text-blue-700 mb-2">🐕 Dog Breeds Gallery</h3>
                </div>
              </div>
              
              <div className="bg-white rounded-xl shadow-lg border border-blue-100 p-8 hover:shadow-xl transition-shadow duration-300">
                <img 
                  src="/gallery.png" 
                  alt="Pet Gallery" 
                  className="w-full h-auto object-contain drop-shadow-xl rounded-xl cursor-pointer hover:scale-105 transition-transform duration-300"
                  onClick={() => window.open('/gallery.png', '_blank')}
                  onError={(e) => {
                    e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDUwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI1MDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzMzMzMzIi8+Cjx0ZXh0IHg9IjI1MCIgeT0iMjEwIiBmaWxsPSIjRkZGRkZGIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjI4Ij5QZXQgR2FsbGVyeTwvdGV4dD4KPHN2Zz4K'
                  }}
                />
                <div className="text-center mt-6">
                  <h3 className="text-xl font-bold text-blue-700 mb-2">🎨 Pet Gallery</h3>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}