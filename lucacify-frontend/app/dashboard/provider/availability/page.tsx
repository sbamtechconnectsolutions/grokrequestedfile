'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  Calendar, Clock, Plus, Trash2, Save, RefreshCw, 
  CheckCircle, XCircle, AlertCircle, Edit3, Copy,
  RotateCcw, Settings, Info, ChevronDown, ChevronUp,
  Sun, Moon, Sunrise, Sunset
} from 'lucide-react';

// Define interfaces for type safety
interface TimeSlot {
  start: string;
  end: string;
}

interface DayAvailability {
  available: boolean;
  slots: TimeSlot[];
}

interface WeeklyAvailability {
  monday: DayAvailability;
  tuesday: DayAvailability;
  wednesday: DayAvailability;
  thursday: DayAvailability;
  friday: DayAvailability;
  saturday: DayAvailability;
  sunday: DayAvailability;
}

interface ProviderAvailabilityData {
  availability: WeeklyAvailability;
  timezone: string;
  autoAcceptBookings: boolean;
  advanceNoticeHours: number;
  maxBookingsPerDay: number;
  bufferTimeBetweenBookings: number; // in minutes
}

const DAYS_OF_WEEK = [
  { key: 'monday', name: 'Monday', short: 'Mon' },
  { key: 'tuesday', name: 'Tuesday', short: 'Tue' },
  { key: 'wednesday', name: 'Wednesday', short: 'Wed' },
  { key: 'thursday', name: 'Thursday', short: 'Thu' },
  { key: 'friday', name: 'Friday', short: 'Fri' },
  { key: 'saturday', name: 'Saturday', short: 'Sat' },
  { key: 'sunday', name: 'Sunday', short: 'Sun' }
];

const PRESET_SCHEDULES = {
  'business-hours': {
    name: 'Business Hours (9 AM - 5 PM)',
    schedule: {
      monday: { available: true, slots: [{ start: '09:00', end: '17:00' }] },
      tuesday: { available: true, slots: [{ start: '09:00', end: '17:00' }] },
      wednesday: { available: true, slots: [{ start: '09:00', end: '17:00' }] },
      thursday: { available: true, slots: [{ start: '09:00', end: '17:00' }] },
      friday: { available: true, slots: [{ start: '09:00', end: '17:00' }] },
      saturday: { available: false, slots: [] },
      sunday: { available: false, slots: [] }
    }
  },
  'extended-hours': {
    name: 'Extended Hours (8 AM - 8 PM)',
    schedule: {
      monday: { available: true, slots: [{ start: '08:00', end: '20:00' }] },
      tuesday: { available: true, slots: [{ start: '08:00', end: '20:00' }] },
      wednesday: { available: true, slots: [{ start: '08:00', end: '20:00' }] },
      thursday: { available: true, slots: [{ start: '08:00', end: '20:00' }] },
      friday: { available: true, slots: [{ start: '08:00', end: '20:00' }] },
      saturday: { available: true, slots: [{ start: '10:00', end: '18:00' }] },
      sunday: { available: false, slots: [] }
    }
  },
  'flexible': {
    name: 'Flexible Schedule',
    schedule: {
      monday: { available: true, slots: [{ start: '09:00', end: '12:00' }, { start: '14:00', end: '18:00' }] },
      tuesday: { available: true, slots: [{ start: '09:00', end: '12:00' }, { start: '14:00', end: '18:00' }] },
      wednesday: { available: true, slots: [{ start: '09:00', end: '12:00' }, { start: '14:00', end: '18:00' }] },
      thursday: { available: true, slots: [{ start: '09:00', end: '12:00' }, { start: '14:00', end: '18:00' }] },
      friday: { available: true, slots: [{ start: '09:00', end: '12:00' }, { start: '14:00', end: '18:00' }] },
      saturday: { available: true, slots: [{ start: '10:00', end: '16:00' }] },
      sunday: { available: true, slots: [{ start: '10:00', end: '16:00' }] }
    }
  },
  '24-7': {
    name: '24/7 Available',
    schedule: {
      monday: { available: true, slots: [{ start: '00:00', end: '23:59' }] },
      tuesday: { available: true, slots: [{ start: '00:00', end: '23:59' }] },
      wednesday: { available: true, slots: [{ start: '00:00', end: '23:59' }] },
      thursday: { available: true, slots: [{ start: '00:00', end: '23:59' }] },
      friday: { available: true, slots: [{ start: '00:00', end: '23:59' }] },
      saturday: { available: true, slots: [{ start: '00:00', end: '23:59' }] },
      sunday: { available: true, slots: [{ start: '00:00', end: '23:59' }] }
    }
  }
};

export default function ProviderAvailabilityPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);
  
  const [availabilityData, setAvailabilityData] = useState<ProviderAvailabilityData>({
    availability: {
      monday: { available: true, slots: [] },
      tuesday: { available: true, slots: [] },
      wednesday: { available: true, slots: [] },
      thursday: { available: true, slots: [] },
      friday: { available: true, slots: [] },
      saturday: { available: false, slots: [] },
      sunday: { available: false, slots: [] }
    },
    timezone: 'Africa/Lagos',
    autoAcceptBookings: false,
    advanceNoticeHours: 24,
    maxBookingsPerDay: 5,
    bufferTimeBetweenBookings: 30
  });

  const [originalData, setOriginalData] = useState<ProviderAvailabilityData | null>(null);

  // Fetch availability data
  const fetchAvailabilityData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      // Replace with actual API call
      // const response = await serviceProviderApi.getAvailability();
      // setAvailabilityData(response.data);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Keep current structure for now
      setOriginalData(JSON.parse(JSON.stringify(availabilityData)));
      
    } catch (error) {
      console.error('Fetch availability error:', error);
      toast.error('Failed to load availability data');
    } finally {
      setLoading(false);
    }
  };

  // Save availability data
  const handleSaveAvailability = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      // Validate availability data
      const isValid = validateAvailability();
      if (!isValid) return;

      // Replace with actual API call
      // const response = await serviceProviderApi.updateAvailability(availabilityData);

      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      toast.success('Availability schedule updated successfully!');
      setHasChanges(false);
      setOriginalData(JSON.parse(JSON.stringify(availabilityData)));
      
    } catch (error) {
      console.error('Save availability error:', error);
      toast.error('Failed to update availability schedule');
    } finally {
      setSaving(false);
    }
  };

  // Validate availability data
  const validateAvailability = (): boolean => {
    // Check if at least one day is available
    const hasAvailableDay = Object.values(availabilityData.availability).some(day => day.available);
    if (!hasAvailableDay) {
      toast.error('You must be available for at least one day of the week');
      return false;
    }

    // Validate time slots
    for (const [dayName, dayData] of Object.entries(availabilityData.availability)) {
      if (dayData.available && dayData.slots.length === 0) {
        toast.error(`Please add at least one time slot for ${dayName}`);
        return false;
      }

      for (const slot of dayData.slots) {
        if (slot.start >= slot.end) {
          toast.error(`Invalid time slot on ${dayName}: start time must be before end time`);
          return false;
        }
      }
    }

    return true;
  };

  // Reset to original data
  const handleResetChanges = () => {
    if (originalData) {
      setAvailabilityData(JSON.parse(JSON.stringify(originalData)));
      setHasChanges(false);
      toast.success('Changes reset to last saved version');
    }
  };

  // Apply preset schedule
  const applyPreset = (presetKey: string) => {
    const preset = PRESET_SCHEDULES[presetKey as keyof typeof PRESET_SCHEDULES];
    if (preset) {
      setAvailabilityData(prev => ({
        ...prev,
        availability: preset.schedule
      }));
      setHasChanges(true);
      setShowPresets(false);
      toast.success(`Applied ${preset.name} schedule`);
    }
  };

  // Toggle day availability
  const toggleDayAvailability = (dayKey: string) => {
    setAvailabilityData(prev => ({
      ...prev,
      availability: {
        ...prev.availability,
        [dayKey]: {
          ...prev.availability[dayKey as keyof WeeklyAvailability],
          available: !prev.availability[dayKey as keyof WeeklyAvailability].available,
          slots: !prev.availability[dayKey as keyof WeeklyAvailability].available 
            ? [{ start: '09:00', end: '17:00' }] 
            : []
        }
      }
    }));
    setHasChanges(true);
  };

  // Add time slot
  const addTimeSlot = (dayKey: string) => {
    setAvailabilityData(prev => {
      const dayData = prev.availability[dayKey as keyof WeeklyAvailability];
      const lastSlot = dayData.slots[dayData.slots.length - 1];
      const newStart = lastSlot ? 
        (parseInt(lastSlot.end.split(':')[0]) + 1).toString().padStart(2, '0') + ':00' : 
        '09:00';
      const newEnd = (parseInt(newStart.split(':')[0]) + 1).toString().padStart(2, '0') + ':00';

      return {
        ...prev,
        availability: {
          ...prev.availability,
          [dayKey]: {
            ...dayData,
            slots: [...dayData.slots, { start: newStart, end: newEnd }]
          }
        }
      };
    });
    setHasChanges(true);
  };

  // Remove time slot
  const removeTimeSlot = (dayKey: string, slotIndex: number) => {
    setAvailabilityData(prev => ({
      ...prev,
      availability: {
        ...prev.availability,
        [dayKey]: {
          ...prev.availability[dayKey as keyof WeeklyAvailability],
          slots: prev.availability[dayKey as keyof WeeklyAvailability].slots.filter((_, index) => index !== slotIndex)
        }
      }
    }));
    setHasChanges(true);
  };

  // Update time slot
  const updateTimeSlot = (dayKey: string, slotIndex: number, field: 'start' | 'end', value: string) => {
    setAvailabilityData(prev => {
      const dayData = prev.availability[dayKey as keyof WeeklyAvailability];
      const updatedSlots = dayData.slots.map((slot, index) => 
        index === slotIndex ? { ...slot, [field]: value } : slot
      );

      return {
        ...prev,
        availability: {
          ...prev.availability,
          [dayKey]: {
            ...dayData,
            slots: updatedSlots
          }
        }
      };
    });
    setHasChanges(true);
  };

  // Copy schedule from one day to another
  const copyDaySchedule = (fromDay: string, toDay: string) => {
    const fromData = availabilityData.availability[fromDay as keyof WeeklyAvailability];
    setAvailabilityData(prev => ({
      ...prev,
      availability: {
        ...prev.availability,
        [toDay]: {
          available: fromData.available,
          slots: [...fromData.slots]
        }
      }
    }));
    setHasChanges(true);
    toast.success(`Copied ${fromDay} schedule to ${toDay}`);
  };

  // Format time for display
  const formatTime = (time: string): string => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${period}`;
  };

  // Get total available hours per week
  const getTotalAvailableHours = (): number => {
    let totalHours = 0;
    Object.values(availabilityData.availability).forEach(day => {
      if (day.available) {
        day.slots.forEach((slot: { start: string; end: string; }) => {
          const start = parseInt(slot.start.split(':')[0]) + parseInt(slot.start.split(':')[1]) / 60;
          const end = parseInt(slot.end.split(':')[0]) + parseInt(slot.end.split(':')[1]) / 60;
          totalHours += end - start;
        });
      }
    });
    return totalHours;
  };

  useEffect(() => {
    fetchAvailabilityData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-8"></div>
            <div className="space-y-6">
              {[...Array(7)].map((_, i) => (
                <div key={i} className="bg-white p-6 rounded-xl h-24"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Availability Schedule</h1>
            <p className="text-gray-600">Set your working hours and availability preferences</p>
          </div>
          
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            {hasChanges && (
              <button
                onClick={handleResetChanges}
                className="flex items-center space-x-2 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:block">Reset</span>
              </button>
            )}
            
            <div className="relative">
              <button
                onClick={() => setShowPresets(!showPresets)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
              >
                <Settings className="h-4 w-4" />
                <span className="hidden sm:block">Presets</span>
                {showPresets ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              
              {showPresets && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                  <div className="p-4">
                    <h4 className="font-medium text-gray-900 mb-3">Quick Presets</h4>
                    <div className="space-y-2">
                      {Object.entries(PRESET_SCHEDULES).map(([key, preset]) => (
                        <button
                          key={key}
                          onClick={() => applyPreset(key)}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md"
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <button
              onClick={handleSaveAvailability}
              disabled={saving || !hasChanges}
              className="flex items-center space-x-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Schedule</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3 mb-2">
              <div className="bg-blue-100 p-2 rounded-full">
                <Calendar className="h-5 w-5 text-blue-600" />
              </div>
              <h3 className="font-medium text-gray-900">Available Days</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {Object.values(availabilityData.availability).filter(day => day.available).length}/7
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3 mb-2">
              <div className="bg-green-100 p-2 rounded-full">
                <Clock className="h-5 w-5 text-green-600" />
              </div>
              <h3 className="font-medium text-gray-900">Weekly Hours</h3>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {getTotalAvailableHours().toFixed(1)}h
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center space-x-3 mb-2">
              <div className="bg-purple-100 p-2 rounded-full">
                <Settings className="h-5 w-5 text-purple-600" />
              </div>
              <h3 className="font-medium text-gray-900">Auto Accept</h3>
            </div>
            <p className="text-lg font-medium text-gray-900">
              {availabilityData.autoAcceptBookings ? 'Enabled' : 'Disabled'}
            </p>
          </div>
        </div>

        {/* Weekly Schedule */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Weekly Schedule</h3>
            <p className="text-sm text-gray-600 mt-1">Configure your availability for each day of the week</p>
          </div>

          <div className="p-6">
            <div className="space-y-4">
              {DAYS_OF_WEEK.map((day) => {
                const dayData = availabilityData.availability[day.key as keyof WeeklyAvailability];
                const isExpanded = expandedDay === day.key;
                
                return (
                  <div key={day.key} className="border border-gray-200 rounded-lg">
                    <div className="p-4 flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <button
                          onClick={() => toggleDayAvailability(day.key)}
                          className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                            dayData.available ? 'bg-blue-600' : 'bg-gray-200'
                          }`}
                        >
                          <span
                            className={`${
                              dayData.available ? 'translate-x-5' : 'translate-x-0'
                            } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                          />
                        </button>
                        
                        <div>
                          <div className="flex items-center space-x-3">
                            <h4 className="font-medium text-gray-900">{day.name}</h4>
                            {dayData.available ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-gray-400" />
                            )}
                          </div>
                          <p className="text-sm text-gray-500">
                            {dayData.available 
                              ? `${dayData.slots.length} time slot${dayData.slots.length !== 1 ? 's' : ''}`
                              : 'Not available'
                            }
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {dayData.available && dayData.slots.length > 0 && (
                          <div className="text-sm text-gray-600">
                            {dayData.slots.map((slot, index) => (
                              <span key={index} className="mr-2">
                                {formatTime(slot.start)}-{formatTime(slot.end)}
                              </span>
                            ))}
                          </div>
                        )}
                        
                        {dayData.available && (
                          <button
                            onClick={() => setExpandedDay(isExpanded ? null : day.key)}
                            className="p-1 text-gray-400 hover:text-gray-600"
                          >
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expanded day details */}
                    {dayData.available && isExpanded && (
                      <div className="px-4 pb-4 border-t border-gray-100">
                        <div className="pt-4">
                          <div className="flex items-center justify-between mb-4">
                            <h5 className="font-medium text-gray-800">Time Slots</h5>
                            <div className="flex items-center space-x-2">
                              <div className="relative">
                                <select
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      copyDaySchedule(e.target.value, day.key);
                                      e.target.value = '';
                                    }
                                  }}
                                  className="text-sm px-3 py-1 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                >
                                  <option value="">Copy from...</option>
                                  {DAYS_OF_WEEK.filter(d => d.key !== day.key && availabilityData.availability[d.key as keyof WeeklyAvailability].available).map(d => (
                                    <option key={d.key} value={d.key}>{d.name}</option>
                                  ))}
                                </select>
                              </div>
                              <button
                                onClick={() => addTimeSlot(day.key)}
                                className="flex items-center space-x-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200 text-sm"
                              >
                                <Plus className="h-3 w-3" />
                                <span>Add Slot</span>
                              </button>
                            </div>
                          </div>

                          <div className="space-y-3">
                            {dayData.slots.map((slot, slotIndex) => (
                              <div key={slotIndex} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                                <div className="flex items-center space-x-2 flex-1">
                                  <input
                                    type="time"
                                    value={slot.start}
                                    onChange={(e) => updateTimeSlot(day.key, slotIndex, 'start', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm"
                                  />
                                  <span className="text-gray-500">to</span>
                                  <input
                                    type="time"
                                    value={slot.end}
                                    onChange={(e) => updateTimeSlot(day.key, slotIndex, 'end', e.target.value)}
                                    className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm"
                                  />
                                </div>
                                <button
                                  onClick={() => removeTimeSlot(day.key, slotIndex)}
                                  className="p-1 text-red-500 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            ))}

                            {dayData.slots.length === 0 && (
                              <div className="text-center py-6">
                                <Clock className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                                <p className="text-gray-500 text-sm">No time slots set</p>
                                <button
                                  onClick={() => addTimeSlot(day.key)}
                                  className="mt-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
                                >
                                  Add your first time slot
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Booking Settings</h3>
            <p className="text-sm text-gray-600 mt-1">Configure how booking requests are handled</p>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Advance Notice Required (hours)
                </label>
                <input
                  type="number"
                  value={availabilityData.advanceNoticeHours}
                  onChange={(e) => {
                    setAvailabilityData(prev => ({
                      ...prev,
                      advanceNoticeHours: parseInt(e.target.value) || 0
                    }));
                    setHasChanges(true);
                  }}
                  min="0"
                  max="168"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="24"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum time customers need to book in advance
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Bookings Per Day
                </label>
                <input
                  type="number"
                  value={availabilityData.maxBookingsPerDay}
                  onChange={(e) => {
                    setAvailabilityData(prev => ({
                      ...prev,
                      maxBookingsPerDay: parseInt(e.target.value) || 1
                    }));
                    setHasChanges(true);
                  }}
                  min="1"
                  max="20"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="5"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Maximum number of bookings you can accept per day
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Buffer Time Between Bookings (minutes)
                </label>
                <input
                  type="number"
                  value={availabilityData.bufferTimeBetweenBookings}
                  onChange={(e) => {
                    setAvailabilityData(prev => ({
                      ...prev,
                      bufferTimeBetweenBookings: parseInt(e.target.value) || 0
                    }));
                    setHasChanges(true);
                  }}
                  min="0"
                  max="120"
                  step="15"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="30"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Time gap between consecutive bookings
                </p>
              </div>

              <div>
                <label className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer">
                  <div>
                    <span className="font-medium text-gray-800">Auto-Accept Bookings</span>
                    <p className="text-sm text-gray-600">Automatically accept booking requests within your available hours</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAvailabilityData(prev => ({
                        ...prev,
                        autoAcceptBookings: !prev.autoAcceptBookings
                      }));
                      setHasChanges(true);
                    }}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                      availabilityData.autoAcceptBookings ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                  >
                    <span
                      className={`${
                        availabilityData.autoAcceptBookings ? 'translate-x-5' : 'translate-x-0'
                      } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                    />
                  </button>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Important Notes:</p>
              <ul className="space-y-1 text-blue-700">
                <li>• Changes to your availability will take effect immediately after saving</li>
                <li>• Existing bookings outside your new schedule will remain unchanged</li>
                <li>• Customers can only book during your available time slots</li>
                <li>• Auto-accept only works for requests that fit your availability and settings</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Unsaved Changes Warning */}
        {hasChanges && (
          <div className="fixed bottom-6 right-6 bg-orange-100 border border-orange-200 rounded-lg p-4 shadow-lg max-w-sm">
            <div className="flex items-start space-x-3">
              <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium text-orange-800">Unsaved Changes</p>
                <p className="text-sm text-orange-700 mt-1">
                  You have unsaved changes to your availability schedule. Don't forget to save!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}