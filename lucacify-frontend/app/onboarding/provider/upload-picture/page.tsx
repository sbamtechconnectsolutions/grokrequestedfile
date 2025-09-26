'use client';
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, AlertCircle, Upload, X, Check, Loader, ChevronLeft, Camera, Shield, Star } from 'lucide-react';
import { cloudinaryUploader } from '@/lib/cloudinary';

interface FormData {
  email: string;
  phone: string;
  password: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  about: string;
  profilePicture: {
    url: string;
    publicId: string;
    originalName: string;
    size: number;
  } | null;
  services: string[];
  petTypes: string[];
  location: {
    city: string;
    state: string;
    address: string;
  };
  age: {
    day: string;
    month: string;
    year: string;
  };
}

// Security constants
const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MIN_IMAGE_DIMENSION = 200;
const MAX_IMAGE_DIMENSION = 4096;

interface ValidationResult {
  isValid: boolean;
  error?: string;
}

interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export default function UploadPictureStep() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<{url: string; publicId: string} | null>(null);
  const [error, setError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({ loaded: 0, total: 0, percentage: 0 });
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Load existing data from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('providerFormData');
      if (stored) {
        try {
          const formData = JSON.parse(stored);
          if (formData.profilePicture?.url) {
            setUploadedImage({
              url: formData.profilePicture.url,
              publicId: formData.profilePicture.publicId
            });
            setPreview(formData.profilePicture.url);
          }
        } catch (e) {
          console.error('Failed to parse stored form data');
        }
      }
    }
  }, []);

  // Security: Validate file type, size and dimensions
  const validateFile = useCallback(async (file: File): Promise<ValidationResult> => {
    // Type validation
    if (!ALLOWED_FILE_TYPES.includes(file.type as any)) {
      return { 
        isValid: false, 
        error: 'Only JPEG, PNG, and WebP images are allowed' 
      };
    }

    // Size validation
    if (file.size > MAX_FILE_SIZE) {
      return { 
        isValid: false, 
        error: 'File size must be less than 5MB' 
      };
    }

    // Dimension validation
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(img.src);
        
        if (img.width < MIN_IMAGE_DIMENSION || img.height < MIN_IMAGE_DIMENSION) {
          resolve({ 
            isValid: false, 
            error: `Image must be at least ${MIN_IMAGE_DIMENSION}x${MIN_IMAGE_DIMENSION} pixels` 
          });
        } else if (img.width > MAX_IMAGE_DIMENSION || img.height > MAX_IMAGE_DIMENSION) {
          resolve({ 
            isValid: false, 
            error: `Image must not exceed ${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION} pixels` 
          });
        } else {
          resolve({ isValid: true });
        }
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(img.src);
        resolve({ 
          isValid: false, 
          error: 'Invalid image file' 
        });
      };
      
      img.src = URL.createObjectURL(file);
    });
  }, []);

  const uploadToCloudinary = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadProgress({ loaded: 0, total: file.size, percentage: 0 });

    try {
      const response = await cloudinaryUploader.uploadImage(
        file,
        (progress) => {
          setUploadProgress(progress);
        }
      );

      const imageData = {
        url: response.secure_url,
        publicId: response.public_id,
        originalName: file.name,
        size: file.size
      };

      setUploadedImage({ url: response.secure_url, publicId: response.public_id });

      // Store in localStorage
      if (typeof window !== 'undefined') {
        const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
        localStorage.setItem('providerFormData', JSON.stringify({
          ...currentData,
          profilePicture: imageData
        }));
      }

      return response;
    } catch (err) {
      console.error('Cloudinary upload error:', err);
      throw err;
    } finally {
      setIsUploading(false);
      setUploadProgress({ loaded: 0, total: 0, percentage: 0 });
    }
  }, []);

  const processFile = useCallback(async (file: File) => {
    setIsValidating(true);
    setError('');

    try {
      const validation = await validateFile(file);
      
      if (!validation.isValid) {
        setError(validation.error!);
        setIsValidating(false);
        return;
      }

      // Clean up previous preview
      if (preview && !uploadedImage?.url) {
        URL.revokeObjectURL(preview);
      }

      // Create preview
      const previewUrl = URL.createObjectURL(file);
      setPreview(previewUrl);
      setSelectedFile(file);
      setIsValidating(false);

      // Upload to Cloudinary immediately
      await uploadToCloudinary(file);

      // Clean up local preview URL since we now have Cloudinary URL
      URL.revokeObjectURL(previewUrl);
      setPreview(uploadedImage?.url || null);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to upload image';
      setError(`Upload failed: ${errorMessage}`);
      
      // Clean up on error
      if (preview && !uploadedImage?.url) {
        URL.revokeObjectURL(preview);
      }
      setPreview(uploadedImage?.url || null);
      setSelectedFile(null);
    } finally {
      setIsValidating(false);
    }
  }, [preview, uploadedImage?.url, validateFile, uploadToCloudinary]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const removeFile = useCallback(() => {
    // Clean up preview URL if it's a local blob
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }
    
    setPreview(null);
    setSelectedFile(null);
    setUploadedImage(null);
    setError('');
    
    // Remove from localStorage
    if (typeof window !== 'undefined') {
      const currentData = JSON.parse(localStorage.getItem('providerFormData') || '{}');
      const { profilePicture, ...rest } = currentData;
      localStorage.setItem('providerFormData', JSON.stringify(rest));
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // Note: You might want to delete the image from Cloudinary here
    // This requires server-side implementation for security
  }, [preview]);

  const handleNext = useCallback(() => {
    if (!uploadedImage) {
      setError('Please upload your profile picture to continue. This is required to verify your identity.');
      return;
    }
    
    setError('');
    setLoading(true);
    
    router.push('/onboarding/provider/select-service');
  }, [uploadedImage, router]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  const isProcessing = isValidating || isUploading || loading;
  const canContinue = uploadedImage && !isProcessing && !error;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Blue Background */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-700 items-center justify-center p-12">
        <div className="text-center text-white max-w-md">
          <div className="mb-8">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Camera className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Build Trust with Your Photo</h2>
            <p className="text-blue-100 text-lg leading-relaxed">
              A professional profile picture helps pet parents feel confident choosing you as their trusted caregiver. Show your friendly, approachable side!
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <Shield className="w-5 h-5 text-green-300" />
              <span className="text-blue-100">Builds trust & credibility</span>
            </div>
            <div className="flex items-center space-x-3">
              <Star className="w-5 h-5 text-yellow-300" />
              <span className="text-blue-100">Professional appearance</span>
            </div>
            <div className="flex items-center space-x-3">
              <User className="w-5 h-5 text-purple-300" />
              <span className="text-blue-100">Identity verification</span>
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
              <User className="h-4 w-4 text-white" />
            </div>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 flex flex-col justify-center px-6 lg:px-12 pb-8">
          <div className="max-w-md mx-auto w-full">
            {/* Mobile Header */}
            <div className="lg:hidden text-center mb-8">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Upload Your Profile Picture</h1>
              <p className="text-gray-600">Add a clear, recent photo of yourself</p>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-3">Upload Your Profile Picture</h1>
              <p className="text-gray-600 text-lg">Add a professional photo to build trust with customers</p>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-6">
              {/* Security Requirements */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-blue-900 mb-2">Photo Requirements:</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Clear, recent photo (not older than 2 years)</li>
                  <li>• Show your face clearly (no sunglasses, hats, or heavy filters)</li>
                  <li>• Professional appearance preferred</li>
                  <li>• JPEG, PNG, or WebP format only</li>
                  <li>• Minimum 200x200 pixels, maximum 4096x4096 pixels</li>
                  <li>• File size must be less than 5MB</li>
                </ul>
              </div>

              {/* File Upload Area */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Profile Picture <span className="text-red-500">*</span>
                </label>
                
                <div 
                  className={`relative w-full aspect-square max-w-xs mx-auto rounded-lg border-2 border-dashed transition-all duration-200 cursor-pointer ${
                    isDragOver 
                      ? 'border-blue-500 bg-blue-50' 
                      : preview 
                        ? 'border-green-400 bg-green-50' 
                        : 'border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50'
                  }`}
                  onClick={() => !isProcessing && fileInputRef.current?.click()}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {isProcessing ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 rounded-lg">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                        <p className="text-sm text-gray-600">
                          {isValidating ? 'Validating...' : isUploading ? `Uploading... ${uploadProgress.percentage}%` : 'Processing...'}
                        </p>
                        {isUploading && (
                          <div className="w-24 bg-gray-200 rounded-full h-1.5 mt-2">
                            <div 
                              className="bg-blue-600 h-1.5 rounded-full transition-all duration-300" 
                              style={{ width: `${uploadProgress.percentage}%` }}
                            ></div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : preview ? (
                    <>
                      <img 
                        src={preview} 
                        alt="Profile preview" 
                        className="w-full h-full object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile();
                        }}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-xs transition-colors duration-200"
                        aria-label="Remove image"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center">
                        <Check className="h-3 w-3" />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full p-6">
                      <Upload className="h-12 w-12 text-gray-400 mb-3" />
                      <p className="text-gray-600 font-medium text-center mb-1">
                        {isDragOver ? 'Drop your photo here' : 'Click to upload or drag & drop'}
                      </p>
                      <p className="text-gray-400 text-sm text-center">
                        JPEG, PNG, WebP (Max 5MB)
                      </p>
                    </div>
                  )}
                </div>
                
                <input 
                  ref={fileInputRef}
                  type="file" 
                  className="hidden" 
                  onChange={handleFileChange} 
                  accept={ALLOWED_FILE_TYPES.join(',')}
                  disabled={isProcessing}
                />
              </div>

              {/* File Actions */}
              {uploadedImage && !isProcessing && (
                <div className="text-center space-y-2">
                  <p className="text-sm text-green-600 font-medium flex items-center justify-center">
                    <Check className="h-4 w-4 mr-1" />
                    Profile picture uploaded successfully
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors duration-200"
                  >
                    Change Photo
                  </button>
                </div>
              )}
              
              {/* Continue Button */}
              <button 
                onClick={handleNext} 
                disabled={!canContinue}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center"
              >
                {isProcessing ? (
                  <>
                    <Loader className="animate-spin h-4 w-4 mr-2" />
                    {isValidating ? 'Validating...' : isUploading ? 'Uploading...' : 'Processing...'}
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 text-center">
              <p className="text-sm text-gray-500 mb-2">Step 9 of 11</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '82%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}