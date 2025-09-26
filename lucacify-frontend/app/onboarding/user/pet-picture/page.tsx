'use client'

import { ChevronLeft, UploadCloud, Loader, X, Camera, AlertCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { cloudinaryUploader } from '@/lib/cloudinary'

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export default function PetPictureScreen() {
  const router = useRouter()
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [petType, setPetType] = useState('pet')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({ loaded: 0, total: 0, percentage: 0 })
  const [error, setError] = useState<string>('')

  useEffect(() => {
    const type = localStorage.getItem('selectedPetType') || 'pet'
    setPetType(type)

    // Check if there's already an uploaded image URL from Cloudinary
    const existingImage = localStorage.getItem('petImageUrl')
    if (existingImage) {
      setSelectedImage(existingImage)
    }
  }, [])

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB')
      return
    }

    setUploading(true)
    setError('')
    setUploadProgress({ loaded: 0, total: file.size, percentage: 0 })

    try {
      // Create temporary preview URL for immediate display
      const previewURL = URL.createObjectURL(file)
      setSelectedImage(previewURL)

      // Upload to Cloudinary
      const response = await cloudinaryUploader.uploadImage(
        file,
        (progress) => {
          setUploadProgress(progress)
        }
      )

      // Clean up temporary preview URL
      URL.revokeObjectURL(previewURL)

      // Store Cloudinary URL in localStorage
      const cloudinaryUrl = response.secure_url
      setSelectedImage(cloudinaryUrl)
      localStorage.setItem('petImageUrl', cloudinaryUrl)
      localStorage.setItem('petImagePublicId', response.public_id)

      console.log('Image uploaded to Cloudinary:', {
        url: cloudinaryUrl,
        publicId: response.public_id,
        originalName: file.name,
        size: file.size
      })

    } catch (error) {
      console.error('Error uploading image:', error)
      setError('Failed to upload image. Please try again.')
      
      // Clean up on error - remove preview and revert to previous state
      if (selectedImage && selectedImage.startsWith('blob:')) {
        URL.revokeObjectURL(selectedImage)
      }
      
      // Restore previous image if any
      const existingImage = localStorage.getItem('petImageUrl')
      setSelectedImage(existingImage)
      
    } finally {
      setUploading(false)
      setUploadProgress({ loaded: 0, total: 0, percentage: 0 })
    }
  }

  const handleNext = () => {
    if (!selectedImage) {
      setError('Please select an image first')
      return
    }
    router.push('/onboarding/user/pet-health')
  }

  const handleSkip = () => {
    // Clear any existing image data
    localStorage.removeItem('petImageUrl')
    localStorage.removeItem('petImagePublicId')
    
    router.push('/onboarding/user/pet-health')
  }

  const handleRemoveImage = () => {
    // Clean up blob URL if it exists
    if (selectedImage && selectedImage.startsWith('blob:')) {
      URL.revokeObjectURL(selectedImage)
    }
    
    setSelectedImage(null)
    setError('')
    localStorage.removeItem('petImageUrl')
    localStorage.removeItem('petImagePublicId')
    
    // Note: You might want to delete the image from Cloudinary here
    // This requires server-side implementation for security
  }

  // Cleanup blob URLs on unmount
  useEffect(() => {
    return () => {
      if (selectedImage && selectedImage.startsWith('blob:')) {
        URL.revokeObjectURL(selectedImage)
      }
    }
  }, [selectedImage])

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Camera className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Show Off Your {petType}!</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              Upload a beautiful photo of your {petType} to personalize their profile 
              and help our community get to know them better.
            </p>
          </div>
          <div className="bg-white/10 rounded-lg p-6">
            <h3 className="font-semibold mb-3">Photo tips:</h3>
            <div className="space-y-2 text-sm text-blue-100">
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Use good lighting for best results</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>Center your pet in the frame</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                <span>JPG or PNG format, max 5MB</span>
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
            disabled={uploading}
          >
            <ChevronLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div className="lg:hidden">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
              <Camera className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Camera className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Add a Photo
              </h1>
              <p className="text-gray-600">
                Upload a picture of your <span className="capitalize text-blue-600">{petType}</span>
              </p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">
                Upload <span className="capitalize text-blue-600">{petType}</span> Photo
              </h1>
              <p className="text-gray-600 text-lg">
                Add a beautiful photo to complete your pet's profile
              </p>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            {/* Image Upload Area */}
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Pet Photo
                </label>
                
                <div className="relative">
                  <div className="w-full aspect-square max-w-sm mx-auto bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors duration-200 overflow-hidden">
                    {uploading ? (
                      <div className="w-full h-full flex flex-col items-center justify-center text-blue-600">
                        <Loader className="h-12 w-12 mb-3 animate-spin" />
                        <p className="text-sm font-medium mb-2">Uploading to cloud...</p>
                        <div className="w-32 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                            style={{ width: `${uploadProgress.percentage}%` }}
                          ></div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{uploadProgress.percentage}%</p>
                      </div>
                    ) : selectedImage ? (
                      <div className="relative w-full h-full group">
                        <img
                          src={selectedImage}
                          alt="Pet preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                          <button
                            onClick={handleRemoveImage}
                            className="bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition-colors duration-200"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor="file-upload"
                        className="w-full h-full flex flex-col items-center justify-center cursor-pointer group"
                      >
                        <UploadCloud className="h-12 w-12 text-gray-400 group-hover:text-blue-500 transition-colors duration-200 mb-3" />
                        <p className="text-gray-600 group-hover:text-blue-600 font-medium mb-1">
                          Click to upload
                        </p>
                        <p className="text-sm text-gray-400">
                          JPG, PNG (Max 5MB)
                        </p>
                      </label>
                    )}
                  </div>

                  {/* Hidden File Input */}
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept="image/*"
                    onChange={handleImageSelect}
                    disabled={uploading}
                  />
                </div>

                {/* Upload Options */}
                {!selectedImage && !uploading && (
                  <div className="flex justify-center mt-4">
                    <label
                      htmlFor="file-upload"
                      className="inline-flex items-center px-4 py-2 border border-blue-600 text-blue-600 bg-white hover:bg-blue-50 rounded-lg cursor-pointer transition-colors duration-200 font-medium"
                    >
                      <UploadCloud className="h-4 w-4 mr-2" />
                      Choose from Gallery
                    </label>
                  </div>
                )}

                {/* Upload Success Message */}
                {selectedImage && !uploading && !selectedImage.startsWith('blob:') && (
                  <div className="text-center mt-4">
                    <p className="text-sm text-green-600 font-medium">
                      ✓ Photo uploaded successfully to cloud storage
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!selectedImage || uploading}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  {uploading ? 'Uploading...' : selectedImage ? 'Continue' : 'Upload a photo to continue'}
                </button>
                
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={uploading}
                  className="w-full text-gray-600 hover:text-gray-800 font-medium py-2 transition-colors duration-200"
                >
                  Skip for now
                </button>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 4 of 6</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '67%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}