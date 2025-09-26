'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  Plus, Edit, Trash2, Eye, EyeOff, Settings, Save, X,
  Package, Clock, DollarSign, MapPin, Users, Star,
  CheckCircle, AlertCircle, RefreshCw, Search, Filter,
  MoreVertical, PlusCircle, Calendar
} from 'lucide-react';
import { serviceProviderApi } from '@/lib/api';

// Define interfaces for type safety
interface CustomRate {
  service: string;
  rate: string; // Form input uses string
  unit: string;
}

interface ApiCustomRate {
  service: string;
  rate: number; // API expects number
  unit: string;
}

interface Pricing {
  hourlyRate: string;
  dayRate: string;
  customRates: CustomRate[];
}

interface ApiPricing {
  hourlyRate?: number;
  dayRate?: number;
  customRates?: ApiCustomRate[];
}

interface ServicesData {
  services: string[];
  animals: string[];
  primaryService: string;
  pricing: Pricing;
  availability: Record<string, any>;
}

interface ServiceForm {
  services: string[];
  animals: string[];
  primaryService: string;
  pricing: Pricing;
}

interface UpdateServicesData {
  services?: string[];
  animals?: string[];
  primaryService?: string;
  pricing?: ApiPricing;
}

export default function ProviderServicesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeView, setActiveView] = useState('grid'); // grid or list
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<null | string>(null);

  // Services data from API
  const [servicesData, setServicesData] = useState<ServicesData>({
    services: [],
    animals: [],
    primaryService: '',
    pricing: {
      hourlyRate: '',
      dayRate: '',
      customRates: []
    },
    availability: {}
  });

  // Service modal form data
  const [serviceForm, setServiceForm] = useState<ServiceForm>({
    services: [],
    animals: [],
    primaryService: '',
    pricing: {
      hourlyRate: '',
      dayRate: '',
      customRates: []
    }
  });

  const [isSaving, setIsSaving] = useState(false);

  // Available service types
  const availableServices = [
    'Pet Sitting', 'Dog Walking', 'Pet Grooming', 'Pet Training',
    'Pet Boarding', 'Pet Daycare', 'Veterinary Care', 'Emergency Care',
    'Pet Transportation', 'Pet Photography', 'Pet Nutrition', 'Behavioral Training'
  ];

  // Available animal types
  const availableAnimals = [
    'Dogs', 'Cats', 'Birds', 'Fish', 'Rabbits', 'Hamsters',
    'Guinea Pigs', 'Reptiles', 'Horses', 'Farm Animals'
  ];

  // Format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN'
    }).format(amount || 0);
  };

  // Fetch services data
  const fetchServicesData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await serviceProviderApi.getProfile();

      if (response.success && response.data.provider) {
        const provider = response.data.provider;
        setServicesData({
          services: provider.services || [],
          animals: provider.animals || [],
          primaryService: provider.primaryService || '',
          pricing: {
            hourlyRate: provider.pricing?.hourlyRate?.toString() || '',
            dayRate: provider.pricing?.dayRate?.toString() || '',
            customRates: provider.pricing?.customRates?.map((rate: ApiCustomRate) => ({
              service: rate.service,
              rate: rate.rate.toString(),
              unit: rate.unit
            })) || []
          },
          availability: provider.availability || {}
        });

        // Initialize form with current data
        setServiceForm({
          services: provider.services || [],
          animals: provider.animals || [],
          primaryService: provider.primaryService || '',
          pricing: {
            hourlyRate: provider.pricing?.hourlyRate?.toString() || '',
            dayRate: provider.pricing?.dayRate?.toString() || '',
            customRates: provider.pricing?.customRates?.map((rate: ApiCustomRate) => ({
              service: rate.service,
              rate: rate.rate.toString(),
              unit: rate.unit
            })) || []
          }
        });
      }
    } catch (error) {
      console.error('Fetch services error:', error);
      toast.error('Failed to load services data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Save services
  const handleSaveServices = async () => {
    try {
      setIsSaving(true);

      const updateData: UpdateServicesData = {
        services: serviceForm.services,
        animals: serviceForm.animals,
        primaryService: serviceForm.primaryService,
        pricing: {
          hourlyRate: serviceForm.pricing.hourlyRate ? parseFloat(serviceForm.pricing.hourlyRate) : undefined,
          dayRate: serviceForm.pricing.dayRate ? parseFloat(serviceForm.pricing.dayRate) : undefined,
          customRates: serviceForm.pricing.customRates.map(rate => ({
            service: rate.service,
            rate: parseFloat(rate.rate) || 0, // Convert rate to number
            unit: rate.unit
          }))
        }
      };

      const response = await serviceProviderApi.updateServices(updateData);

      if (response.success) {
        toast.success('Services updated successfully!');
        setIsServiceModalOpen(false);
        fetchServicesData();
      } else {
        throw new Error(response.message || 'Failed to update services');
      }
    } catch (error) {
      console.error('Save services error:', error);
      toast.error('Failed to update services');
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle service selection
  const toggleService = (service: string) => {
    setServiceForm(prev => ({
      ...prev,
      services: prev.services.includes(service)
        ? prev.services.filter(s => s !== service)
        : [...prev.services, service]
    }));
  };

  // Toggle animal selection
  const toggleAnimal = (animal: string) => {
    setServiceForm(prev => ({
      ...prev,
      animals: prev.animals.includes(animal)
        ? prev.animals.filter(a => a !== animal)
        : [...prev.animals, animal]
    }));
  };

  // Add custom rate
  const addCustomRate = () => {
    setServiceForm(prev => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        customRates: [
          ...prev.pricing.customRates,
          { service: '', rate: '', unit: 'per_service' }
        ]
      }
    }));
  };

  // Remove custom rate
  const removeCustomRate = (index: number) => {
    setServiceForm(prev => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        customRates: prev.pricing.customRates.filter((_, i) => i !== index)
      }
    }));
  };

  // Update custom rate
  const updateCustomRate = (index: number, field: keyof CustomRate, value: string) => {
    setServiceForm(prev => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        customRates: prev.pricing.customRates.map((rate, i) =>
          i === index ? { ...rate, [field]: value } : rate
        )
      }
    }));
  };

  useEffect(() => {
    fetchServicesData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white p-6 rounded-xl h-48"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Services</h1>
            <p className="text-gray-600">Manage your services, pricing, and availability</p>
          </div>

          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <button
              onClick={() => fetchServicesData(true)}
              disabled={refreshing}
              className="p-2 text-gray-500 hover:text-blue-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={() => setIsServiceModalOpen(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
            >
              <Settings className="h-4 w-4" />
              <span>Manage Services</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-3 rounded-full">
                <Package className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Active Services</p>
                <p className="text-2xl font-bold text-gray-900">{servicesData.services.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="bg-green-100 p-3 rounded-full">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Animals Served</p>
                <p className="text-2xl font-bold text-gray-900">{servicesData.animals.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="bg-purple-100 p-3 rounded-full">
                <DollarSign className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Hourly Rate</p>
                <p className="text-2xl font-bold text-gray-900">
                  {servicesData.pricing.hourlyRate ? formatCurrency(parseFloat(servicesData.pricing.hourlyRate)) : 'Not Set'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="bg-orange-100 p-3 rounded-full">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Day Rate</p>
                <p className="text-2xl font-bold text-gray-900">
                  {servicesData.pricing.dayRate ? formatCurrency(parseFloat(servicesData.pricing.dayRate)) : 'Not Set'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Service */}
        {servicesData.primaryService && (
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 mb-8 text-white">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-2">Primary Service</h3>
                <p className="text-xl font-bold">{servicesData.primaryService}</p>
                <p className="text-blue-100 mt-1">This is your main service offering</p>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-full">
                <Star className="h-8 w-8" />
              </div>
            </div>
          </div>
        )}

        {/* Services Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Services List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Services Offered</h3>
              <p className="text-gray-600 text-sm mt-1">Services you currently provide</p>
            </div>

            <div className="p-6">
              {servicesData.services.length > 0 ? (
                <div className="space-y-3">
                  {servicesData.services.map((service, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="bg-blue-100 p-2 rounded-full">
                          <Package className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{service}</p>
                          {service === servicesData.primaryService && (
                            <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                              Primary
                            </span>
                          )}
                        </div>
                      </div>
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No services added yet</p>
                  <button
                    onClick={() => setIsServiceModalOpen(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                  >
                    Add Services
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Animals Served */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900">Animals You Care For</h3>
              <p className="text-gray-600 text-sm mt-1">Types of pets you work with</p>
            </div>

            <div className="p-6">
              {servicesData.animals.length > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {servicesData.animals.map((animal, index) => (
                    <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                      <div className="bg-green-100 p-2 rounded-full">
                        <Users className="h-4 w-4 text-green-600" />
                      </div>
                      <span className="font-medium text-gray-900">{animal}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">No animal types selected</p>
                  <button
                    onClick={() => setIsServiceModalOpen(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                  >
                    Select Animals
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pricing Section */}
        <div className="mt-8 bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Pricing Structure</h3>
            <p className="text-gray-600 text-sm mt-1">Your current pricing configuration</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="p-4 bg-green-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Hourly Rate</p>
                    <p className="text-2xl font-bold text-green-600 mt-1">
                      {servicesData.pricing.hourlyRate ? formatCurrency(parseFloat(servicesData.pricing.hourlyRate)) : 'Not Set'}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-green-500" />
                </div>
              </div>

              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Day Rate</p>
                    <p className="text-2xl font-bold text-blue-600 mt-1">
                      {servicesData.pricing.dayRate ? formatCurrency(parseFloat(servicesData.pricing.dayRate)) : 'Not Set'}
                    </p>
                  </div>
                  <Calendar className="h-8 w-8 text-blue-500" />
                </div>
              </div>
            </div>

            {/* Custom Rates */}
            {servicesData.pricing.customRates.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Custom Service Rates</h4>
                <div className="space-y-3">
                  {servicesData.pricing.customRates.map((rate, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{rate.service}</p>
                        <p className="text-sm text-gray-600">{rate.unit}</p>
                      </div>
                      <p className="font-semibold text-gray-900">{formatCurrency(parseFloat(rate.rate))}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Service Management Modal */}
        {isServiceModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white p-6 border-b border-gray-200 rounded-t-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-gray-900">Manage Services & Pricing</h3>
                  <button
                    onClick={() => setIsServiceModalOpen(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>

              <div className="p-6">
                {/* Primary Service */}
                <div className="mb-8">
                  <h4 className="font-semibold text-gray-900 mb-4">Primary Service</h4>
                  <select
                    value={serviceForm.primaryService}
                    onChange={(e) => setServiceForm(prev => ({ ...prev, primaryService: e.target.value }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Primary Service</option>
                    {serviceForm.services.map((service) => (
                      <option key={service} value={service}>{service}</option>
                    ))}
                  </select>
                </div>

                {/* Services Selection */}
                <div className="mb-8">
                  <h4 className="font-semibold text-gray-900 mb-4">Services Offered</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {availableServices.map((service) => (
                      <label key={service} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                        <span className="font-medium text-gray-700">{service}</span>
                        <input
                          type="checkbox"
                          checked={serviceForm.services.includes(service)}
                          onChange={() => toggleService(service)}
                          className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Animals Selection */}
                <div className="mb-8">
                  <h4 className="font-semibold text-gray-900 mb-4">Animals You Care For</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {availableAnimals.map((animal) => (
                      <label key={animal} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100">
                        <span className="font-medium text-gray-700">{animal}</span>
                        <input
                          type="checkbox"
                          checked={serviceForm.animals.includes(animal)}
                          onChange={() => toggleAnimal(animal)}
                          className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Pricing */}
                <div className="mb-8">
                  <h4 className="font-semibold text-gray-900 mb-4">Base Pricing</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Hourly Rate (NGN)
                      </label>
                      <input
                        type="number"
                        value={serviceForm.pricing.hourlyRate}
                        onChange={(e) => setServiceForm(prev => ({
                          ...prev,
                          pricing: { ...prev.pricing, hourlyRate: e.target.value }
                        }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="5000"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Day Rate (NGN)
                      </label>
                      <input
                        type="number"
                        value={serviceForm.pricing.dayRate}
                        onChange={(e) => setServiceForm(prev => ({
                          ...prev,
                          pricing: { ...prev.pricing, dayRate: e.target.value }
                        }))}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="25000"
                        min="0"
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Rates */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-semibold text-gray-900">Custom Service Rates</h4>
                    <button
                      type="button"
                      onClick={addCustomRate}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center space-x-1"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Custom Rate</span>
                    </button>
                  </div>

                  {serviceForm.pricing.customRates.map((rate, index) => (
                    <div key={index} className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg mb-3">
                      <div className="sm:col-span-2">
                        <select
                          value={rate.service}
                          onChange={(e) => updateCustomRate(index, 'service', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select Service</option>
                          <option value="Pet Grooming">Pet Grooming</option>
                          <option value="Pet Training Session">Pet Training Session</option>
                          <option value="Overnight Boarding">Overnight Boarding</option>
                          <option value="Emergency Care">Emergency Care</option>
                          <option value="Pet Photography">Pet Photography</option>
                        </select>
                      </div>
                      <div>
                        <input
                          type="number"
                          value={rate.rate}
                          onChange={(e) => updateCustomRate(index, 'rate', e.target.value)}
                          placeholder="Rate"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                          min="0"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <select
                          value={rate.unit}
                          onChange={(e) => updateCustomRate(index, 'unit', e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="per_service">per service</option>
                          <option value="per_hour">per hour</option>
                          <option value="per_day">per day</option>
                          <option value="per_week">per week</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removeCustomRate(index)}
                          className="text-red-600 hover:text-red-700 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setIsServiceModalOpen(false)}
                    className="flex-1 px-4 py-3 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveServices}
                    disabled={isSaving}
                    className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}