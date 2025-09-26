//C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\user\pet-breed\page.tsx
'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Search, Plus, Edit3 } from 'lucide-react'
import BreedIcon from '@/components/common/BreedIcon';

// Type definitions
type PetType = 'Dog' | 'Cat' | 'Monkey' | 'Squirrel' | 'Parrot' | 'Bird' | 'Rabbit';

interface Breed {
  name: string;
}

type BreedMap = Record<PetType, Breed[]>;
type IconMap = Record<string, string>;
type ColorMap = Record<string, string>;

// Breed icon mapping - Replace these placeholder URLs with actual icon paths
const breedIconMap: IconMap = {
  // Dog breeds
  'German shepherd': '/icons/breeds/german-shepherd.png',
  'Bulldog': '/icons/breeds/bulldog.png',
  'Chihuahua': '/icons/breeds/chihuahua.png',
  'Poodle': '/icons/breeds/poodle.png',
  'Maltipoo': '/icons/breeds/maltipoo.png',
  'Bullmastiff': '/icons/breeds/bullmastiff.png',
  'Alstasian': '/icons/breeds/alstasian.png',
  
  // Cat breeds
  'Siamese': '/icons/breeds/siamese.png',
  'Persian': '/icons/breeds/persian.png',
  'Maine Coon': '/icons/breeds/maine-coon.png',
  'British Shorthair': '/icons/breeds/british-shorthair.png',
  'Ragdoll': '/icons/breeds/ragdoll.png',
  'Bengal': '/icons/breeds/bengal.png',
  'Russian Blue': '/icons/breeds/russian-blue.png',
  
  // Monkey breeds
  'Capuchin': '/icons/breeds/capuchin.png',
  'Marmoset': '/icons/breeds/marmoset.png',
  'Squirrel Monkey': '/icons/breeds/squirrel-monkey.png',
  'Macaque': '/icons/breeds/macaque.png',
  'Spider Monkey': '/icons/breeds/spider-monkey.png',
  
  // Squirrel breeds
  'Eastern Gray': '/icons/breeds/eastern-gray.png',
  'Red Squirrel': '/icons/breeds/red-squirrel.png',
  'Flying Squirrel': '/icons/breeds/flying-squirrel.png',
  'Ground Squirrel': '/icons/breeds/ground-squirrel.png',
  'Tree Squirrel': '/icons/breeds/tree-squirrel.png',
  
  // Parrot breeds
  'African Grey': '/icons/breeds/african-grey.png',
  'Macaw': '/icons/breeds/macaw.png',
  'Cockatiel': '/icons/breeds/cockatiel.png',
  'Amazon Parrot': '/icons/breeds/amazon-parrot.png',
  'Conure': '/icons/breeds/conure.png',
  'Lovebird': '/icons/breeds/lovebird.png',
  
  // Bird breeds
  'Canary': '/icons/breeds/canary.png',
  'Finch': '/icons/breeds/finch.png',
  'Budgerigar': '/icons/breeds/budgerigar.png',
  'Cockatoo': '/icons/breeds/cockatoo.png',
  'Dove': '/icons/breeds/dove.png',
  'Parakeet': '/icons/breeds/parakeet.png',
  
  // Rabbit breeds
  'Holland Lop': '/icons/breeds/holland-lop.png',
  'Netherland Dwarf': '/icons/breeds/netherland-dwarf.png',
  'Mini Rex': '/icons/breeds/mini-rex.png',
  'Lionhead': '/icons/breeds/lionhead.png',
  'Flemish Giant': '/icons/breeds/flemish-giant.png',
  'Angora': '/icons/breeds/angora.png'
};

// Background colors for different breeds
const breedBgColors: ColorMap = {
  // Dog breeds
  'German shepherd': 'bg-amber-100/70',
  'Bulldog': 'bg-orange-100/70',
  'Chihuahua': 'bg-yellow-100/70',
  'Poodle': 'bg-purple-100/70',
  'Maltipoo': 'bg-pink-100/70',
  'Bullmastiff': 'bg-red-100/70',
  'Alstasian': 'bg-gray-100/70',
  
  // Cat breeds
  'Siamese': 'bg-blue-100/70',
  'Persian': 'bg-indigo-100/70',
  'Maine Coon': 'bg-green-100/70',
  'British Shorthair': 'bg-slate-100/70',
  'Ragdoll': 'bg-rose-100/70',
  'Bengal': 'bg-orange-100/70',
  'Russian Blue': 'bg-cyan-100/70',
  
  // Monkey breeds
  'Capuchin': 'bg-amber-100/70',
  'Marmoset': 'bg-yellow-100/70',
  'Squirrel Monkey': 'bg-lime-100/70',
  'Macaque': 'bg-stone-100/70',
  'Spider Monkey': 'bg-neutral-100/70',
  
  // Squirrel breeds
  'Eastern Gray': 'bg-gray-100/70',
  'Red Squirrel': 'bg-red-100/70',
  'Flying Squirrel': 'bg-sky-100/70',
  'Ground Squirrel': 'bg-yellow-100/70',
  'Tree Squirrel': 'bg-green-100/70',
  
  // Parrot breeds
  'African Grey': 'bg-gray-100/70',
  'Macaw': 'bg-red-100/70',
  'Cockatiel': 'bg-yellow-100/70',
  'Amazon Parrot': 'bg-green-100/70',
  'Conure': 'bg-orange-100/70',
  'Lovebird': 'bg-pink-100/70',
  
  // Bird breeds
  'Canary': 'bg-yellow-100/70',
  'Finch': 'bg-orange-100/70',
  'Budgerigar': 'bg-blue-100/70',
  'Cockatoo': 'bg-pink-100/70',
  'Dove': 'bg-gray-100/70',
  'Parakeet': 'bg-green-100/70',
  
  // Rabbit breeds
  'Holland Lop': 'bg-brown-100/70',
  'Netherland Dwarf': 'bg-gray-100/70',
  'Mini Rex': 'bg-purple-100/70',
  'Lionhead': 'bg-amber-100/70',
  'Flemish Giant': 'bg-stone-100/70',
  'Angora': 'bg-pink-100/70'
};

// Text colors for different breeds
const breedTextColors: ColorMap = {
  // Dog breeds
  'German shepherd': 'text-amber-800',
  'Bulldog': 'text-orange-800',
  'Chihuahua': 'text-yellow-800',
  'Poodle': 'text-purple-800',
  'Maltipoo': 'text-pink-800',
  'Bullmastiff': 'text-red-800',
  'Alstasian': 'text-gray-800',
  
  // Cat breeds
  'Siamese': 'text-blue-800',
  'Persian': 'text-indigo-800',
  'Maine Coon': 'text-green-800',
  'British Shorthair': 'text-slate-800',
  'Ragdoll': 'text-rose-800',
  'Bengal': 'text-orange-800',
  'Russian Blue': 'text-cyan-800',
  
  // Monkey breeds
  'Capuchin': 'text-amber-800',
  'Marmoset': 'text-yellow-800',
  'Squirrel Monkey': 'text-lime-800',
  'Macaque': 'text-stone-800',
  'Spider Monkey': 'text-neutral-800',
  
  // Squirrel breeds
  'Eastern Gray': 'text-gray-800',
  'Red Squirrel': 'text-red-800',
  'Flying Squirrel': 'text-sky-800',
  'Ground Squirrel': 'text-yellow-800',
  'Tree Squirrel': 'text-green-800',
  
  // Parrot breeds
  'African Grey': 'text-gray-800',
  'Macaw': 'text-red-800',
  'Cockatiel': 'text-yellow-800',
  'Amazon Parrot': 'text-green-800',
  'Conure': 'text-orange-800',
  'Lovebird': 'text-pink-800',
  
  // Bird breeds
  'Canary': 'text-yellow-800',
  'Finch': 'text-orange-800',
  'Budgerigar': 'text-blue-800',
  'Cockatoo': 'text-pink-800',
  'Dove': 'text-gray-800',
  'Parakeet': 'text-green-800',
  
  // Rabbit breeds
  'Holland Lop': 'text-brown-800',
  'Netherland Dwarf': 'text-gray-800',
  'Mini Rex': 'text-purple-800',
  'Lionhead': 'text-amber-800',
  'Flemish Giant': 'text-stone-800',
  'Angora': 'text-pink-800'
};

// Temporary hardcoded breed list per pet type.
// Later, this will be fetched from the backend (optional).
const breedMap: BreedMap = {
  Dog: [
    { name: 'German shepherd' },
    { name: 'Bulldog' },
    { name: 'Chihuahua' },
    { name: 'Poodle' },
    { name: 'Maltipoo' },
    { name: 'Bullmastiff' },
    { name: 'Alstasian' }
  ],
  Cat: [
    { name: 'Siamese' },
    { name: 'Persian' },
    { name: 'Maine Coon' },
    { name: 'British Shorthair' },
    { name: 'Ragdoll' },
    { name: 'Bengal' },
    { name: 'Russian Blue' }
  ],
  Monkey: [
    { name: 'Capuchin' },
    { name: 'Marmoset' },
    { name: 'Squirrel Monkey' },
    { name: 'Macaque' },
    { name: 'Spider Monkey' }
  ],
  Squirrel: [
    { name: 'Eastern Gray' },
    { name: 'Red Squirrel' },
    { name: 'Flying Squirrel' },
    { name: 'Ground Squirrel' },
    { name: 'Tree Squirrel' }
  ],
  Parrot: [
    { name: 'African Grey' },
    { name: 'Macaw' },
    { name: 'Cockatiel' },
    { name: 'Amazon Parrot' },
    { name: 'Conure' },
    { name: 'Lovebird' }
  ],
  Bird: [
    { name: 'Canary' },
    { name: 'Finch' },
    { name: 'Budgerigar' },
    { name: 'Cockatoo' },
    { name: 'Dove' },
    { name: 'Parakeet' }
  ],
  Rabbit: [
    { name: 'Holland Lop' },
    { name: 'Netherland Dwarf' },
    { name: 'Mini Rex' },
    { name: 'Lionhead' },
    { name: 'Flemish Giant' },
    { name: 'Angora' }
  ]
}

export default function PetBreedScreen() {
  const router = useRouter()
  const [petType, setPetType] = useState<PetType>('Dog')
  const [selectedBreed, setSelectedBreed] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState<string>('')
  
  // NEW: Custom breed functionality
  const [showCustomInput, setShowCustomInput] = useState<boolean>(false)
  const [customBreed, setCustomBreed] = useState<string>('')
  const [isCustomBreed, setIsCustomBreed] = useState<boolean>(false)

  const breeds = breedMap[petType] || []

  useEffect(() => {
    const storedType = localStorage.getItem('selectedPetType') as PetType || 'Dog'
    setPetType(storedType)
  }, [])

  // NEW: Handle custom breed input
  const handleCustomBreedSubmit = () => {
    if (customBreed.trim()) {
      const trimmedBreed = customBreed.trim()
      setSelectedBreed(trimmedBreed)
      setIsCustomBreed(true)
      setShowCustomInput(false)
      setSearchTerm('')
    }
  }

  // NEW: Handle selecting predefined breed
  const handlePredefinedBreedSelect = (breedName: string) => {
    setSelectedBreed(breedName)
    setIsCustomBreed(false)
    setCustomBreed('')
    setShowCustomInput(false)
  }

  // NEW: Handle custom breed cancel
  const handleCustomBreedCancel = () => {
    setShowCustomInput(false)
    setCustomBreed('')
  }

  const handleSelect = () => {
    if (!selectedBreed) return
    localStorage.setItem('petBreed', selectedBreed)
    // NEW: Store whether it's a custom breed for potential backend handling
    localStorage.setItem('isCustomBreed', isCustomBreed.toString())
    router.push('/onboarding/user/pet-size')
  }

  // UPDATED: Filter breeds to exclude exact matches when showing custom option
  const filteredBreeds = breeds.filter((breed: Breed) =>
    breed.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // NEW: Check if search term could be a custom breed
  const hasExactMatch = breeds.some((breed: Breed) => 
    breed.name.toLowerCase() === searchTerm.toLowerCase()
  )

  const showCustomOption = searchTerm.length > 2 && !hasExactMatch && !showCustomInput

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">
                {petType.toLowerCase() === 'dog' ? '🐕' : 
                 petType.toLowerCase() === 'cat' ? '🐱' : 
                 petType.toLowerCase() === 'bird' ? '🐦' : 
                 petType.toLowerCase() === 'rabbit' ? '🐰' : '🐾'}
              </span>
            </div>
            <h2 className="text-3xl font-bold mb-4">Choose Your {petType} Breed</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Different breeds have unique characteristics, care requirements, and health considerations. 
              Selecting the right breed helps us provide tailored recommendations.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Breed-specific insights:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Nutritional requirements</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Exercise and activity needs</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Common health conditions</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Grooming requirements</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form - Keep original structure but with professional styling */}
      <div className="w-full lg:w-1/2 flex flex-col">
        {/* Header with Back Button */}
        <div className="flex items-center justify-between p-6 lg:p-8">
          <button onClick={() => router.back()} className="flex items-center justify-center w-10 h-10 rounded-full border border-gray-300 hover:bg-gray-50 transition-colors duration-200">
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm">
                {petType.toLowerCase() === 'dog' ? '🐕' : 
                 petType.toLowerCase() === 'cat' ? '🐱' : 
                 petType.toLowerCase() === 'bird' ? '🐦' : 
                 petType.toLowerCase() === 'rabbit' ? '🐰' : '🐾'}
              </span>
            </div>
          </div>
        </div>

        {/* Content - Keep original structure */}
        <div className="w-full max-w-sm self-center flex flex-col flex-grow relative z-10 px-6">
          <div className="bg-white rounded-3xl p-6 shadow-lg border border-gray-200 mb-6">
            <h1 className="text-3xl font-bold text-gray-800 mb-2 capitalize">
              <span className="text-blue-600">{petType}</span> breed
            </h1>
            <p className="text-gray-600 font-medium">Select your {petType}'s Breed</p>
          </div>

          {/* Search Input - Keep original structure */}
          <div className="relative mb-6">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-blue-500/20 rounded-full">
              <Search className="h-5 w-5 text-blue-600" />
            </div>
            <input 
              type="text"
              placeholder="Search breeds or type custom breed"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border-2 border-gray-300 rounded-2xl py-4 pl-16 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 shadow-sm font-medium"
            />
          </div>

          {/* NEW: Custom Breed Input Modal */}
          {showCustomInput && (
            <div className="mb-6 bg-blue-50 border-2 border-blue-200 rounded-2xl p-4">
              <h3 className="text-blue-800 font-semibold mb-3 flex items-center">
                <Edit3 className="h-4 w-4 mr-2" />
                Enter Custom Breed
              </h3>
              <input
                type="text"
                placeholder={`Enter your ${petType.toLowerCase()}'s breed`}
                value={customBreed}
                onChange={(e) => setCustomBreed(e.target.value)}
                className="w-full bg-white border border-blue-300 rounded-lg py-3 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-300 mb-3"
                autoFocus
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleCustomBreedSubmit()
                  }
                }}
              />
              <div className="flex space-x-2">
                <button
                  onClick={handleCustomBreedSubmit}
                  disabled={!customBreed.trim()}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                >
                  Add Breed
                </button>
                <button
                  onClick={handleCustomBreedCancel}
                  className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Breed List - UPDATED to include custom option */}
          <div className="flex-grow overflow-y-auto space-y-4 pr-2" style={{maxHeight: 'calc(100vh - 400px)'}}>
            {/* NEW: Show custom breed option */}
            {showCustomOption && (
              <button
                onClick={() => setShowCustomInput(true)}
                className="w-full flex items-center p-5 rounded-3xl shadow-lg transition-all duration-300 hover:shadow-2xl border-2 border-dashed border-blue-300 bg-blue-50 hover:bg-blue-100 transform hover:scale-105"
              >
                <div className="relative p-1 rounded-full mr-4 bg-blue-200">
                  <div className="h-14 w-14 rounded-full bg-blue-500 flex items-center justify-center">
                    <Plus className="h-8 w-8 text-white" />
                  </div>
                </div>
                <div className="text-left">
                  <span className="font-bold text-lg text-blue-700 block">
                    Add "{searchTerm}"
                  </span>
                  <span className="text-sm text-blue-600">
                    Custom breed not in list
                  </span>
                </div>
              </button>
            )}

            {/* NEW: Show selected custom breed */}
            {isCustomBreed && selectedBreed && (
              <button
                onClick={() => handlePredefinedBreedSelect(selectedBreed)}
                className="w-full flex items-center p-5 rounded-3xl shadow-lg transition-all duration-300 hover:shadow-2xl border-2 bg-green-600 text-white shadow-2xl border-green-300/50 scale-105"
              >
                <div className="relative p-1 rounded-full mr-4 bg-white/20">
                  <div className="h-14 w-14 rounded-full bg-white/30 flex items-center justify-center">
                    <Edit3 className="h-8 w-8 text-white" />
                  </div>
                </div>
                <div className="text-left">
                  <span className="font-bold text-lg text-white block">
                    {selectedBreed}
                  </span>
                  <span className="text-sm text-green-100">
                    Custom breed (Selected)
                  </span>
                </div>
              </button>
            )}

            {/* Existing breed list */}
            {filteredBreeds.map((breed: Breed) => {
              const isSelected = selectedBreed === breed.name && !isCustomBreed
              const bgColor = breedBgColors[breed.name] || 'bg-gray-100/70'
              const textColor = breedTextColors[breed.name] || 'text-gray-800'
              const iconPath = breedIconMap[breed.name] || '/icons/breeds/default-breed.png'
              
              return (
                <button
                  key={breed.name}
                  onClick={() => handlePredefinedBreedSelect(breed.name)}
                  className={`w-full flex items-center p-5 rounded-3xl shadow-lg transition-all duration-300 hover:shadow-2xl border-2 transform hover:scale-105 ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-2xl border-blue-300/50 scale-105'
                      : 'bg-white border-gray-300 hover:-translate-y-1'
                  }`}
                >
                  {/* Breed Icon - Keep original structure */}
                  <div className={`relative p-1 rounded-full mr-4 ${isSelected ? 'bg-white/20' : 'bg-blue-100'}`}>
                    <BreedIcon 
                      breed={breed.name} 
                      size={56} 
                      className="h-14 w-14 rounded-full object-cover"
                    />
                  </div>
                  
                  {/* Breed Name - Keep original structure */}
                  <span className={`font-bold text-lg ${isSelected ? 'text-white' : 'text-gray-800'}`}>
                    {breed.name}
                  </span>
                </button>
              )
            })}

            {/* NEW: Show message when no breeds found */}
            {filteredBreeds.length === 0 && searchTerm && !showCustomOption && !showCustomInput && (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No breeds found matching "{searchTerm}"</p>
                <button
                  onClick={() => setShowCustomInput(true)}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add as Custom Breed
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Select Button - Keep original structure */}
        <div className="w-full max-w-sm self-center mt-6 px-6 pb-8">
          <button
            type="button"
            onClick={handleSelect}
            disabled={!selectedBreed}
            className={`w-full py-5 px-6 rounded-2xl text-white font-bold shadow-2xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed ${
              selectedBreed 
                ? 'bg-blue-600 hover:bg-blue-700 hover:-translate-y-1' 
                : 'bg-gray-400'
            }`}
          >
            Select
          </button>
        </div>
      </div>
    </div>
  )
}