'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  Calendar, Clock, User, MapPin, Phone, MessageSquare, Star,
  Filter, Search, RefreshCw, MoreVertical, CheckCircle, AlertCircle,
  XCircle, Play, Pause, Eye, Edit, Navigation, Camera, FileText,
  DollarSign, CreditCard, Users, Package, TrendingUp, Download,
  ChevronDown, ChevronUp, ArrowRight, Send, Upload, X, Check,
  Heart, Shield, Award, Target, Zap, Activity, Bell, Settings,
  Home, BarChart2, Loader
} from 'lucide-react';
import ServiceProviderNavbar from '@/components/common/ServiceProviderNavbar';

// Define interfaces for type safety
interface Customer {
  name?: string;
  email?: string;
  phone?: string;
  avatar?: string;
}

interface Pet {
  name?: string;
  type?: string;
  breed?: string;
  image_url?: string;
}

interface PetInfo {
  pet?: Pet;
  specialInstructions?: string;
}

interface Location {
  type?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
  };
  instructions?: string;
}

interface Payment {
  status?: string;
}

interface Pricing {
  totalAmount?: number;
}

interface Booking {
  _id: string;
  bookingNumber: string;
  customer?: Customer;
  serviceType?: string;
  status: string;
  scheduledDate: string;
  startTime?: string;
  duration?: number;
  pets?: PetInfo[];
  location?: Location;
  payment?: Payment;
  pricing?: Pricing;
  createdAt: string;
  serviceProgress?: Array<{ milestone: string; completed: boolean }>;
}

interface Stats {
  totalBookings: number;
  pendingBookings: number;
  ongoingBookings: number;
  completedBookings: number;
  todayBookings: number;
  weeklyEarnings: number;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  location: string;
  notificationCount: number;
  rating: number;
  totalReviews: number;
}

interface ProgressData {
  [key: string]: any; // Adjust based on actual progress data structure
}

interface LocationUpdates {
  [key: string]: any; // Adjust based on actual location updates structure
}

interface StatusUpdateForm {
  status: string;
  reason: string;
  notes: string;
}

interface ProgressForm {
  milestone: string;
  notes: string;
  images: File[];
}

interface FilterOption {
  value: string;
  label: string;
  count: number;
  color?: string;
}

export default function ProviderBookingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [actionLoading, setActionLoading] = useState('');

  // User data for navbar
  const [userData, setUserData] = useState<UserData>({
    id: '',
    name: '',
    email: '',
    avatar: null,
    role: 'service_provider',
    location: '',
    notificationCount: 0,
    rating: 0,
    totalReviews: 0
  });

  // Bookings data
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<Stats>({
    totalBookings: 0,
    pendingBookings: 0,
    ongoingBookings: 0,
    completedBookings: 0,
    todayBookings: 0,
    weeklyEarnings: 0
  });

  // Filter options
  const filterOptions: FilterOption[] = [
    { value: 'all', label: 'All Bookings', count: 0 },
    { value: 'pending', label: 'Pending', count: 0, color: 'yellow' },
    { value: 'confirmed', label: 'Confirmed', count: 0, color: 'blue' },
    { value: 'in_progress', label: 'In Progress', count: 0, color: 'green' },
    { value: 'completed', label: 'Completed', count: 0, color: 'gray' },
    { value: 'cancelled', label: 'Cancelled', count: 0, color: 'red' },
    { value: 'today', label: 'Today', count: 0, color: 'purple' }
  ];

  // Enhanced service progress tracking
  const [progressData, setProgressData] = useState<ProgressData>({});
  const [locationUpdates, setLocationUpdates] = useState<LocationUpdates>({});

  // Form states for various actions
  const [statusUpdateForm, setStatusUpdateForm] = useState<StatusUpdateForm>({
    status: '',
    reason: '',
    notes: ''
  });
  const [progressForm, setProgressForm] = useState<ProgressForm>({
    milestone: '',
    notes: '',
    images: []
  });

  // Fetch bookings data
  const fetchBookings = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/api/provider/bookings`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('lucacify-token');
        router.push('/auth/login');
        return;
      }

      const data = await response.json();

      if (data.success) {
        setBookings(data.data.bookings || []);
        setStats(data.data.stats || {});
        
        // Update user data if available
        if (data.data.provider) {
          setUserData(prev => ({
            ...prev,
            ...data.data.provider,
            role: 'service_provider'
          }));
        }
        
        setError('');
      } else {
        throw new Error(data.message || 'Failed to fetch bookings');
      }
    } catch (err: unknown) {
      console.error('Fetch bookings error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchBookings();
  }, []);

  // Update filter counts
  const getFilterCounts = (): FilterOption[] => {
    const counts: { [key: string]: number } = {
      all: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      confirmed: bookings.filter(b => b.status === 'confirmed').length,
      in_progress: bookings.filter(b => b.status === 'in_progress').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      cancelled: bookings.filter(b => ['cancelled', 'declined'].includes(b.status)).length,
      today: bookings.filter(b => {
        const today = new Date().toDateString();
        return new Date(b.scheduledDate).toDateString() === today;
      }).length
    };
    
    return filterOptions.map(option => ({
      ...option,
      count: counts[option.value] || 0
    }));
  };

  // Filter and search bookings
  const getFilteredBookings = (): Booking[] => {
    let filtered = [...bookings];

    // Apply status filter
    if (selectedFilter !== 'all') {
      if (selectedFilter === 'today') {
        const today = new Date().toDateString();
        filtered = filtered.filter(booking => 
          new Date(booking.scheduledDate).toDateString() === today
        );
      } else if (selectedFilter === 'cancelled') {
        filtered = filtered.filter(booking => 
          ['cancelled', 'declined'].includes(booking.status)
        );
      } else {
        filtered = filtered.filter(booking => booking.status === selectedFilter);
      }
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(booking =>
        booking.customer?.name?.toLowerCase()?.includes(query) ||
        booking.bookingNumber?.toLowerCase()?.includes(query) ||
        booking.serviceType?.toLowerCase()?.includes(query) ||
        booking.pets?.some(pet => 
          pet.pet?.name?.toLowerCase()?.includes(query) ||
          pet.pet?.type?.toLowerCase()?.includes(query)
        )
      );
    }

    // Sort by most recent first
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  // Format currency
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN'
    }).format(amount || 0);
  };

  // Get status badge styling
  const getStatusBadge = (status: string): string => {
    const styles: { [key: string]: string } = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
      in_progress: 'bg-green-100 text-green-800 border-green-200',
      completed: 'bg-gray-100 text-gray-800 border-gray-200',
      cancelled: 'bg-red-100 text-red-800 border-red-200',
      declined: 'bg-red-100 text-red-800 border-red-200',
      no_show: 'bg-orange-100 text-orange-800 border-orange-200'
    };
    return styles[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    const icons: { [key: string]: React.ComponentType<{ className?: string }> } = {
      pending: Clock,
      confirmed: CheckCircle,
      in_progress: Play,
      completed: CheckCircle,
      cancelled: XCircle,
      declined: XCircle,
      no_show: AlertCircle
    };
    const IconComponent = icons[status] || AlertCircle;
    return <IconComponent className="h-4 w-4" />;
  };

  // Handle status update
  const handleStatusUpdate = async (bookingId: string, newStatus: string, reason = '') => {
    if (!bookingId || !newStatus) return;

    setActionLoading(`status-${bookingId}`);
    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      
      const response = await fetch(`${apiUrl}/api/provider/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus, reason })
      });

      const data = await response.json();
      
      if (data.success) {
        toast.success(`Booking ${newStatus === 'confirmed' ? 'confirmed' : 'updated'} successfully!`);
        fetchBookings(true);
        setShowDetailsModal(false);
      } else {
        throw new Error(data.message || 'Failed to update booking status');
      }
    } catch (error: unknown) {
      console.error('Status update error:', error);
      toast.error('Failed to update booking status');
    } finally {
      setActionLoading('');
    }
  };

  // Handle service progress update
  const handleProgressUpdate = async (bookingId: string, milestone: string, notes: string, images: File[] = []) => {
    setActionLoading(`progress-${bookingId}`);
    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      
      const response = await fetch(`${apiUrl}/api/provider/bookings/${bookingId}/progress`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          milestone, 
          notes, 
          images,
          completed: true 
        })
      });

      const data = await response.json();
      
      if (data.success) {
        toast.success('Progress updated successfully!');
        fetchBookings(true);
        setProgressForm({ milestone: '', notes: '', images: [] });
      } else {
        throw new Error(data.message || 'Failed to update progress');
      }
    } catch (error: unknown) {
      console.error('Progress update error:', error);
      toast.error('Failed to update progress');
    } finally {
      setActionLoading('');
    }
  };

  // Get time display for booking
  const getTimeDisplay = (booking: Booking): string => {
    const date = new Date(booking.scheduledDate);
    const isToday = date.toDateString() === new Date().toDateString();
    const isTomorrow = date.toDateString() === new Date(Date.now() + 24 * 60 * 60 * 1000).toDateString();
    
    let dateDisplay = '';
    if (isToday) dateDisplay = 'Today';
    else if (isTomorrow) dateDisplay = 'Tomorrow';
    else dateDisplay = date.toLocaleDateString();
    
    return `${dateDisplay} at ${booking.startTime || 'TBD'}`;
  };

  // Get booking progress percentage
  const getProgressPercentage = (booking: Booking): number => {
    if (booking.status === 'completed') return 100;
    if (booking.status === 'cancelled') return 0;
    
    if (booking.status === 'in_progress') {
      const completedMilestones = booking.serviceProgress?.filter(p => p.completed).length || 0;
      const totalMilestones = booking.serviceProgress?.length || 1;
      return Math.round((completedMilestones / totalMilestones) * 100);
    }
    
    const progressMap: { [key: string]: number } = {
      pending: 10,
      confirmed: 30,
      in_progress: 60
    };
    
    return progressMap[booking.status] || 0;
  };

  // Handle user data updates
  const handleUserDataUpdate = (updatedUserData: Partial<UserData>) => {
    setUserData(prev => ({ ...prev, ...updatedUserData }));
  };

  // Booking Details Modal Component
  const BookingDetailsModal = ({ booking, onClose }: { booking: Booking | null; onClose: () => void }) => {
    if (!booking) return null;

    const progress = getProgressPercentage(booking);

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 p-6 rounded-t-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Booking Details</h3>
                <p className="text-sm text-gray-600">#{booking.bookingNumber}</p>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Status and Progress */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(booking.status)}
                  <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadge(booking.status)}`}>
                    {booking.status.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-gray-600">{progress}% Complete</span>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Customer and Pet Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Customer Information</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <img
                      src={booking.customer?.avatar || `https://placehold.co/48x48/E5E7EB/6B7280?text=${booking.customer?.name?.charAt(0) || 'C'}`}
                      alt={booking.customer?.name || 'Customer'}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div>
                      <p className="font-medium text-gray-900">{booking.customer?.name || 'Unknown Customer'}</p>
                      <p className="text-sm text-gray-600">{booking.customer?.email || 'No email'}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{booking.customer?.phone || 'No phone provided'}</span>
                  </div>
                  <div className="flex space-x-2">
                    <button className="flex-1 bg-blue-100 text-blue-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-200">
                      <MessageSquare className="h-4 w-4 inline mr-1" />
                      Message
                    </button>
                    <button className="flex-1 bg-green-100 text-green-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-green-200">
                      <Phone className="h-4 w-4 inline mr-1" />
                      Call
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Pet Information</h4>
                <div className="space-y-3">
                  {booking.pets?.length ? booking.pets.map((petInfo, index) => (
                    <div key={index} className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                      <img
                        src={petInfo.pet?.image_url || `https://placehold.co/40x40/DBEAFE/1E40AF?text=${petInfo.pet?.name?.charAt(0) || 'P'}`}
                        alt={petInfo.pet?.name || 'Pet'}
                        className="w-10 h-10 rounded-full object-cover"
                      />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{petInfo.pet?.name || 'Pet'}</p>
                        <p className="text-sm text-gray-600">{petInfo.pet?.type || 'Unknown'} • {petInfo.pet?.breed || 'Unknown'}</p>
                        {petInfo.specialInstructions && (
                          <p className="text-xs text-blue-700 mt-1">{petInfo.specialInstructions}</p>
                        )}
                      </div>
                    </div>
                  )) : (
                    <p className="text-gray-500 text-sm">No pet information available</p>
                  )}
                </div>
              </div>
            </div>

            {/* Service Details */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Service Details</h4>
              <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Service Type:</span>
                  <span className="font-medium text-gray-900 capitalize">{booking.serviceType || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Scheduled:</span>
                  <span className="font-medium text-gray-900">{getTimeDisplay(booking)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Duration:</span>
                  <span className="font-medium text-gray-900">{booking.duration || 0} minutes</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Amount:</span>
                  <span className="font-bold text-green-600">{formatCurrency(booking.pricing?.totalAmount || 0)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Payment Status:</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    booking.payment?.status === 'completed' ? 'bg-green-100 text-green-800' :
                    booking.payment?.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {booking.payment?.status?.toUpperCase() || 'UNKNOWN'}
                  </span>
                </div>
              </div>
            </div>

            {/* Location */}
            {booking.location && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Location</h4>
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <div className="flex items-start space-x-2">
                    <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">{booking.location.type?.replace('_', ' ').toUpperCase() || 'N/A'}</p>
                      {booking.location.address && (
                        <p className="text-sm text-gray-600">
                          {booking.location.address.street || ''}, {booking.location.address.city || ''}, {booking.location.address.state || ''}
                        </p>
                      )}
                      {booking.location.instructions && (
                        <p className="text-sm text-blue-600 mt-1">Instructions: {booking.location.instructions}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
              {booking.status === 'pending' && (
                <>
                  <button
                    onClick={() => handleStatusUpdate(booking._id, 'confirmed')}
                    disabled={actionLoading === `status-${booking._id}`}
                    className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    {actionLoading === `status-${booking._id}` ? (
                      <Loader className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    Accept Booking
                  </button>
                  <button
                    onClick={() => handleStatusUpdate(booking._id, 'declined', 'Provider declined')}
                    disabled={actionLoading === `status-${booking._id}`}
                    className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Decline
                  </button>
                </>
              )}
              
              {booking.status === 'confirmed' && (
                <button
                  onClick={() => handleStatusUpdate(booking._id, 'in_progress')}
                  disabled={actionLoading === `status-${booking._id}`}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {actionLoading === `status-${booking._id}` ? (
                    <Loader className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Play className="h-4 w-4 mr-2" />
                  )}
                  Start Service
                </button>
              )}
              
              {booking.status === 'in_progress' && (
                <button
                  onClick={() => handleStatusUpdate(booking._id, 'completed')}
                  disabled={actionLoading === `status-${booking._id}`}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {actionLoading === `status-${booking._id}` ? (
                    <Loader className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Complete Service
                </button>
              )}

              <button
                onClick={() => router.push(`/dashboard/provider/messages?booking=${booking._id}`)}
                className="flex items-center px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Message Customer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Booking Card Component
  const BookingCard = ({ booking }: { booking: Booking }) => {
    const progress = getProgressPercentage(booking);
    
    return (
      <div 
        className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer"
        onClick={() => {
          setSelectedBooking(booking);
          setShowDetailsModal(true);
        }}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <img
                src={booking.customer?.avatar || `https://placehold.co/48x48/E5E7EB/6B7280?text=${booking.customer?.name?.charAt(0) || 'C'}`}
                alt={booking.customer?.name || 'Customer'}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div>
                <h3 className="font-semibold text-gray-900">{booking.customer?.name || 'Unknown Customer'}</h3>
                <p className="text-sm text-gray-600 capitalize">{booking.serviceType || 'Service'}</p>
                <p className="text-xs text-gray-500">#{booking.bookingNumber}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusBadge(booking.status)}`}>
                {booking.status.replace('_', ' ').toUpperCase()}
              </span>
              <button className="p-1 text-gray-400 hover:text-gray-600">
                <MoreVertical className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Pet Info */}
          <div className="mb-4">
            <div className="flex flex-wrap gap-2">
              {booking.pets?.length ? booking.pets.map((petInfo, index) => (
                <div key={index} className="flex items-center space-x-2 bg-blue-50 px-3 py-1 rounded-full">
                  <div className="w-6 h-6 rounded-full bg-blue-200 flex items-center justify-center">
                    <span className="text-xs font-medium text-blue-700">
                      {petInfo.pet?.name?.charAt(0) || 'P'}
                    </span>
                  </div>
                  <span className="text-sm text-blue-700">{petInfo.pet?.name || 'Pet'}</span>
                  <span className="text-xs text-blue-600">({petInfo.pet?.type || 'Unknown'})</span>
                </div>
              )) : (
                <span className="text-sm text-gray-500">No pets listed</span>
              )}
            </div>
          </div>

          {/* Scheduling Info */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1 text-gray-600">
                <Calendar className="h-4 w-4" />
                <span className="text-sm">{getTimeDisplay(booking)}</span>
              </div>
              {booking.duration && (
                <div className="flex items-center space-x-1 text-gray-600">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">{booking.duration}min</span>
                </div>
              )}
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-gray-900">{formatCurrency(booking.pricing?.totalAmount || 0)}</p>
              <p className="text-xs text-gray-500">
                Payment: {booking.payment?.status?.toUpperCase() || 'Unknown'}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm text-gray-600">Progress</span>
              <span className="text-sm font-medium text-gray-900">{progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all duration-300 ${
                  booking.status === 'completed' ? 'bg-green-500' :
                  booking.status === 'in_progress' ? 'bg-blue-500' :
                  booking.status === 'cancelled' ? 'bg-red-500' :
                  'bg-yellow-500'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            {booking.status === 'pending' && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStatusUpdate(booking._id, 'confirmed');
                  }}
                  disabled={actionLoading === `status-${booking._id}`}
                  className="flex-1 bg-green-100 text-green-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-green-200 disabled:opacity-50"
                >
                  Accept
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStatusUpdate(booking._id, 'declined', 'Provider declined');
                  }}
                  disabled={actionLoading === `status-${booking._id}`}
                  className="flex-1 bg-red-100 text-red-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-red-200 disabled:opacity-50"
                >
                  Decline
                </button>
              </>
            )}
            {booking.status === 'confirmed' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusUpdate(booking._id, 'in_progress');
                }}
                disabled={actionLoading === `status-${booking._id}`}
                className="flex-1 bg-blue-100 text-blue-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-blue-200 disabled:opacity-50"
              >
                Start Service
              </button>
            )}
            {booking.status === 'in_progress' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusUpdate(booking._id, 'completed');
                }}
                disabled={actionLoading === `status-${booking._id}`}
                className="flex-1 bg-green-100 text-green-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-green-200 disabled:opacity-50"
              >
                Complete Service
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Main render
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <ServiceProviderNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white p-6 rounded-xl h-32"></div>
              ))}
            </div>
            <div className="bg-white rounded-xl h-96"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <ServiceProviderNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
        <div className="max-w-7xl mx-auto flex items-center justify-center h-[50vh]">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-900">{error}</p>
            <button
              onClick={() => fetchBookings(true)}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center mx-auto"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <ServiceProviderNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Bookings Dashboard</h1>
            <p className="text-gray-600">Manage and track your service bookings</p>
          </div>
          
          <div className="flex items-center space-x-4 mt-4 sm:mt-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bookings..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 w-64"
              />
            </div>
            <button
              onClick={() => fetchBookings(true)}
              disabled={refreshing}
              className="p-2 text-gray-500 hover:text-blue-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalBookings}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Bookings</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.pendingBookings}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Weekly Earnings</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{formatCurrency(stats.weeklyEarnings)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
          <div className="flex flex-wrap gap-2">
            {getFilterCounts().map((filter) => (
              <button
                key={filter.value}
                onClick={() => setSelectedFilter(filter.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedFilter === filter.value
                    ? `bg-${filter.color || 'blue'}-100 text-${filter.color || 'blue'}-700`
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter.label} ({filter.count})
              </button>
            ))}
          </div>
        </div>

        {/* Bookings List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6">
            {getFilteredBookings().length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {getFilteredBookings().map((booking) => (
                  <BookingCard key={booking._id} booking={booking} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No bookings found for the selected filter</p>
              </div>
            )}
          </div>
        </div>

        {/* Booking Details Modal */}
        <BookingDetailsModal
          booking={selectedBooking}
          onClose={() => {
            setSelectedBooking(null);
            setShowDetailsModal(false);
          }}
        />
      </div>
    </div>
  );
}