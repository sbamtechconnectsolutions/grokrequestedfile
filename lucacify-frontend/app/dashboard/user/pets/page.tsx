//C:\LUCACIFY PROJECT\lucacify-frontend\app\dashboard\user\pets\page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Edit2, 
  Camera, 
  Heart, 
  Activity, 
  Calendar,
  Ruler,
  User,
  MapPin,
  Plus,
  Loader,
  AlertCircle,
  Check,
  X
} from 'lucide-react';
import { cloudinaryUploader } from '@/lib/cloudinary';

interface Pet {
  id: string;
  name: string;
  type: string;
  breed: string;
  gender: string;
  age: { years: number; months: number };
  size: string;
  weight?: { value: number; lastUpdated: string };
  color?: { primary: string; secondary?: string };
  image_url: string;
  mainImage: string;
  isCompleted: boolean;
  notes?: string;
  healthInfo?: {
    allergies: Array<{
      type: string;
      severity: string;
      notes: string;
    }>;
    medicalConditions: Array<any>;
  };
  createdAt: string;
  updatedAt: string;
}

interface EditFormData {
  name: string;
  breed: string;
  gender: string;
  age: { years: number; months: number };
  size: string;
  weight: string;
  notes: string;
  color: { primary: string; secondary: string };
}

export default function PetProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pets, setPets] = useState<Pet[]>([]);
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<EditFormData>({
    name: '',
    breed: '',
    gender: '',
    age: { years: 0, months: 0 },
    size: '',
    weight: '',
    notes: '',
    color: { primary: '', secondary: '' }
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch pets data
  useEffect(() => {
    const fetchPets = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('lucacify-token');
        
        if (!token) {
          router.push('/auth/login');
          return;
        }

        const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
        const response = await fetch(`${apiUrl}/api/pets`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch pets');
        }

        const data = await response.json();
        setPets(data.pets || []);
        
        if (data.pets && data.pets.length > 0) {
          setSelectedPet(data.pets[0]);
          initializeEditForm(data.pets[0]);
        }
        
      } catch (err) {
        console.error('Fetch pets error:', err);
        setError('Failed to load pet information');
      } finally {
        setLoading(false);
      }
    };

    fetchPets();
  }, [router]);

  // Initialize edit form with pet data
  const initializeEditForm = (pet: Pet) => {
    setEditForm({
      name: pet.name || '',
      breed: pet.breed || '',
      gender: pet.gender || '',
      age: pet.age || { years: 0, months: 0 },
      size: pet.size || '',
      weight: pet.weight?.value?.toString() || '',
      notes: pet.notes || '',
      color: {
        primary: pet.color?.primary || '',
        secondary: pet.color?.secondary || ''
      }
    });
  };

  // Handle pet selection
  const handlePetSelect = (pet: Pet) => {
    setSelectedPet(pet);
    initializeEditForm(pet);
    setIsEditing(false);
  };

  // Handle image upload
  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedPet) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB');
      return;
    }

    setIsUploadingImage(true);

    try {
      // Upload to Cloudinary
      const response = await cloudinaryUploader.uploadImage(file);
      
      // Update pet with new image URL
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const updateResponse = await fetch(`${apiUrl}/api/pets/${selectedPet.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_url: response.secure_url
        }),
      });

      if (updateResponse.ok) {
        // Update local state
        const updatedPet = { ...selectedPet, image_url: response.secure_url, mainImage: response.secure_url };
        setSelectedPet(updatedPet);
        
        // Update pets array
        setPets(prev => prev.map(p => p.id === selectedPet.id ? updatedPet : p));
        
        alert('Pet photo updated successfully!');
      } else {
        throw new Error('Failed to update pet photo in database');
      }
    } catch (error) {
      console.error('Image upload error:', error);
      alert('Failed to update pet photo. Please try again.');
    } finally {
      setIsUploadingImage(false);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  // Handle form submission
  const handleSave = async () => {
    if (!selectedPet) return;

    setIsSaving(true);

    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const updateData: any = {
        name: editForm.name,
        breed: editForm.breed,
        gender: editForm.gender,
        age: editForm.age,
        size: editForm.size,
        notes: editForm.notes,
        color: editForm.color
      };

      if (editForm.weight) {
        updateData.weight = parseFloat(editForm.weight);
      }

      const response = await fetch(`${apiUrl}/api/pets/${selectedPet.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      if (response.ok) {
        // Update local state
        const updatedPet = { ...selectedPet, ...updateData };
        setSelectedPet(updatedPet);
        setPets(prev => prev.map(p => p.id === selectedPet.id ? updatedPet : p));
        setIsEditing(false);
        alert('Pet information updated successfully!');
      } else {
        throw new Error('Failed to update pet information');
      }
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save pet information. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle cancel edit
  const handleCancelEdit = () => {
    if (selectedPet) {
      initializeEditForm(selectedPet);
    }
    setIsEditing(false);
  };

  // Format age display
  const formatAge = (age: { years: number; months: number }) => {
    if (!age) return 'Unknown';
    const { years, months } = age;
    if (years === 0) return `${months} month${months !== 1 ? 's' : ''}`;
    if (months === 0) return `${years} year${years !== 1 ? 's' : ''}`;
    return `${years} year${years !== 1 ? 's' : ''}, ${months} month${months !== 1 ? 's' : ''}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader className="h-12 w-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading pet profiles...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => router.back()}
                  className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <ArrowLeft className="h-6 w-6" />
                </button>
                <h1 className="text-2xl font-bold text-gray-900">My Pets</h1>
              </div>
            </div>
          </div>
        </div>

        {/* No pets message */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <Heart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No pets registered yet</h2>
            <p className="text-gray-600 mb-8">Get started by registering your first pet</p>
            <button
              onClick={() => router.push('/onboarding/user/pet-type')}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Register Your Pet
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.back()}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900">My Pets</h1>
            </div>
            <button
              onClick={() => router.push('/onboarding/user/pet-type')}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Pet</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Pet List Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <h3 className="font-semibold text-gray-900 mb-4">Your Pets ({pets.length})</h3>
              <div className="space-y-2">
                {pets.map((pet) => (
                  <button
                    key={pet.id}
                    onClick={() => handlePetSelect(pet)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedPet?.id === pet.id 
                        ? 'bg-blue-50 border-2 border-blue-200' 
                        : 'hover:bg-gray-50 border-2 border-transparent'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <img
                        src={pet.image_url || pet.mainImage || `https://placehold.co/40x40/A8D5BA/333333?text=${pet.name.charAt(0).toUpperCase()}`}
                        alt={pet.name}
                        className="h-10 w-10 rounded-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = `https://placehold.co/40x40/A8D5BA/333333?text=${pet.name.charAt(0).toUpperCase()}`;
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{pet.name}</p>
                        <p className="text-sm text-gray-500 truncate capitalize">{pet.type}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pet Profile Details */}
          <div className="lg:col-span-3">
            {selectedPet && (
              <div className="space-y-6">
                
                {/* Pet Header Card */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
                    <div className="relative">
                      <img
                        src={selectedPet.image_url || selectedPet.mainImage || `https://placehold.co/120x120/A8D5BA/333333?text=${selectedPet.name.charAt(0).toUpperCase()}`}
                        alt={selectedPet.name}
                        className="h-24 w-24 rounded-full object-cover border-4 border-white shadow-lg"
                        onError={(e) => {
                          e.currentTarget.src = `https://placehold.co/120x120/A8D5BA/333333?text=${selectedPet.name.charAt(0).toUpperCase()}`;
                        }}
                      />
                      <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors">
                        <Camera className="h-3 w-3" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          disabled={isUploadingImage}
                        />
                      </label>
                      {isUploadingImage && (
                        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                          <Loader className="h-6 w-6 animate-spin text-white" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h2 className="text-2xl font-bold text-gray-900">{selectedPet.name}</h2>
                          <p className="text-gray-600 capitalize">
                            {selectedPet.breed ? `${selectedPet.breed} • ` : ''}{selectedPet.type}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            Registered on {new Date(selectedPet.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={() => setIsEditing(!isEditing)}
                          className="flex items-center space-x-2 text-blue-600 hover:text-blue-700"
                        >
                          <Edit2 className="h-4 w-4" />
                          <span>{isEditing ? 'Cancel' : 'Edit'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pet Information */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-6">Pet Information</h3>
                  
                  {isEditing ? (
                    // Edit Form
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Breed</label>
                          <input
                            type="text"
                            value={editForm.breed}
                            onChange={(e) => setEditForm({...editForm, breed: e.target.value})}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                          <select
                            value={editForm.gender}
                            onChange={(e) => setEditForm({...editForm, gender: e.target.value})}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="">Select Gender</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="unknown">Unknown</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Size</label>
                          <select
                            value={editForm.size}
                            onChange={(e) => setEditForm({...editForm, size: e.target.value})}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          >
                            <option value="">Select Size</option>
                            <option value="extra_small">Extra Small</option>
                            <option value="small">Small</option>
                            <option value="medium">Medium</option>
                            <option value="large">Large</option>
                            <option value="extra_large">Extra Large</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Age (Years)</label>
                          <input
                            type="number"
                            value={editForm.age.years}
                            onChange={(e) => setEditForm({
                              ...editForm, 
                              age: {...editForm.age, years: parseInt(e.target.value) || 0}
                            })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            min="0"
                            max="50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Age (Months)</label>
                          <input
                            type="number"
                            value={editForm.age.months}
                            onChange={(e) => setEditForm({
                              ...editForm, 
                              age: {...editForm.age, months: parseInt(e.target.value) || 0}
                            })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            min="0"
                            max="11"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Weight (kg)</label>
                          <input
                            type="number"
                            value={editForm.weight}
                            onChange={(e) => setEditForm({...editForm, weight: e.target.value})}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            step="0.1"
                            min="0"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Primary Color</label>
                          <input
                            type="text"
                            value={editForm.color.primary}
                            onChange={(e) => setEditForm({
                              ...editForm, 
                              color: {...editForm.color, primary: e.target.value}
                            })}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                        <textarea
                          value={editForm.notes}
                          onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                          rows={4}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Any additional notes about your pet..."
                        />
                      </div>

                      <div className="flex space-x-4">
                        <button
                          onClick={handleSave}
                          disabled={isSaving}
                          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center space-x-2"
                        >
                          {isSaving && <Loader className="h-4 w-4 animate-spin" />}
                          <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          disabled={isSaving}
                          className="bg-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-400 disabled:opacity-50 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    // View Mode
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Name</p>
                          <p className="font-medium text-gray-900">{selectedPet.name}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                          <Heart className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Breed</p>
                          <p className="font-medium text-gray-900">{selectedPet.breed || 'Not specified'}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <User className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Gender</p>
                          <p className="font-medium text-gray-900 capitalize">{selectedPet.gender || 'Not specified'}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Age</p>
                          <p className="font-medium text-gray-900">{formatAge(selectedPet.age)}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                          <Ruler className="h-5 w-5 text-teal-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Size</p>
                          <p className="font-medium text-gray-900 capitalize">{selectedPet.size?.replace('_', ' ') || 'Not specified'}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center">
                          <Activity className="h-5 w-5 text-pink-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Weight</p>
                          <p className="font-medium text-gray-900">
                            {selectedPet.weight?.value ? `${selectedPet.weight.value} kg` : 'Not specified'}
                          </p>
                        </div>
                      </div>
                      
                      {selectedPet.color?.primary && (
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                            <div className={`w-6 h-6 rounded-full border-2 border-white shadow-sm`} style={{backgroundColor: selectedPet.color.primary}}></div>
                          </div>
                          <div>
                            <p className="text-sm text-gray-500">Color</p>
                            <p className="font-medium text-gray-900 capitalize">{selectedPet.color.primary}</p>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                          <MapPin className="h-5 w-5 text-indigo-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Type</p>
                          <p className="font-medium text-gray-900 capitalize">{selectedPet.type}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {selectedPet.notes && !isEditing && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <h4 className="font-medium text-gray-900 mb-2">Notes</h4>
                      <p className="text-gray-700">{selectedPet.notes}</p>
                    </div>
                  )}
                </div>

                {/* Health Information */}
                {selectedPet.healthInfo && (selectedPet.healthInfo.allergies?.length > 0 || selectedPet.healthInfo.medicalConditions?.length > 0) && (
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-6">Health Information</h3>
                    
                    {selectedPet.healthInfo.allergies?.length > 0 && (
                      <div className="mb-6">
                        <h4 className="font-medium text-gray-900 mb-3">Allergies</h4>
                        <div className="space-y-3">
                          {selectedPet.healthInfo.allergies.map((allergy, index) => (
                            <div key={index} className="bg-red-50 border border-red-200 rounded-lg p-4">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-red-800">{allergy.type}</span>
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  allergy.severity === 'severe' ? 'bg-red-200 text-red-800' :
                                  allergy.severity === 'moderate' ? 'bg-yellow-200 text-yellow-800' :
                                  'bg-green-200 text-green-800'
                                }`}>
                                  {allergy.severity}
                                </span>
                              </div>
                              {allergy.notes && (
                                <p className="text-red-700 text-sm mt-1">{allergy.notes}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {selectedPet.healthInfo.medicalConditions?.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Medical Conditions</h4>
                        <div className="space-y-2">
                          {selectedPet.healthInfo.medicalConditions.map((condition, index) => (
                            <div key={index} className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                              <span className="font-medium text-orange-800">{condition.condition || condition}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}