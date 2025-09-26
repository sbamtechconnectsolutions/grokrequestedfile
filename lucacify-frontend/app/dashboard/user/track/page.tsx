'use client'

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ChevronLeft, 
  CheckCircle, 
  Phone, 
  MessageSquare, 
  Video, 
  Calendar, 
  Clock, 
  Star, 
  MapPin, 
  RefreshCw, 
  Truck, 
  Package, 
  Mail, 
  X, 
  Check,
  Loader,
  AlertCircle,
  Users
} from 'lucide-react';
import DashboardNavbar from '@/components/common/DashboardNavbar';

// Types
interface ServiceBooking {
  _id: string;
  serviceType: string;
  provider: {
    _id: string;
    name: string;
    profileImg: string;
    location: string;
    isVerified: boolean;
    rating: number;
    email: string;
    phone: string;
  };
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  pickupTime: string;
  dropoffTime: string;
  pickupDate: string;
  dropoffDate: string;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'released';
  currentLocation?: string;
  createdAt: string;
}

interface ProductOrder {
  _id: string;
  orderNumber: string;
  items: Array<{
    product: {
      name: string;
      images: string[];
    };
    quantity: number;
    unitPrice: number;
  }>;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'refunded';
  pricing: {
    total: number;
  };
  shippingAddress: {
    fullName: string;
    street: string;
    city: string;
    state: string;
  };
  shipping: {
    trackingNumber?: string;
    estimatedDelivery?: string;
    actualDelivery?: string;
  };
  createdAt: string;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  location: string;
  notificationCount: number;
  pet: {
    name: string;
    profileImageUrl: string;
  };
  chatNotifications: number;
  cartItems: number;
}

// Component Props Interfaces
interface FilteredData {
  ongoingServices: ServiceBooking[];
  pendingProducts: ProductOrder[];
  awaitingSessions: ServiceBooking[];
}

interface TrackMainPageProps {
  data: FilteredData;
  totalPurchases: number;
  ongoingPurchases: number;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onServiceClick: (booking: ServiceBooking) => void;
  onProductClick: (order: ProductOrder) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

interface EmptyStateProps {
  icon: React.ComponentType<any>;
  title: string;
  description: string;
  actionButton?: React.ReactNode;
}

// API Functions
const api = {
  // Get API URL with validation
  getApiUrl: () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
    if (!apiUrl) {
      throw new Error('API URL is not configured. Please check your .env.local file');
    }
    return apiUrl;
  },

  // Fetch user dashboard data
  async getUserDashboard() {
    const token = localStorage.getItem('lucacify-token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const apiUrl = this.getApiUrl();
    console.log('Making request to:', `${apiUrl}/api/user/dashboard`);

    const response = await fetch(`${apiUrl}/api/user/dashboard`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('lucacify-token');
        throw new Error('Authentication failed');
      }
      throw new Error(`Failed to fetch user data: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Get user's service bookings
  async getServiceBookings() {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/bookings/user`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch service bookings');
    }

    return response.json();
  },

  // Get user's product orders
  async getOrders() {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/orders`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch orders');
    }

    return response.json();
  },

  // Track specific booking
  async trackBooking(bookingId: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/bookings/${bookingId}/track`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to track booking');
    }

    return response.json();
  },

  // Track specific order
  async trackOrder(orderId: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/orders/${orderId}/track`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to track order');
    }

    return response.json();
  },

  // Release payment for completed service
  async releasePayment(bookingId: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/payments/release`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bookingId }),
    });

    if (!response.ok) {
      throw new Error('Failed to release payment');
    }

    return response.json();
  },

  // Submit rating and review
  async submitReview(bookingId: string, rating: number, comment: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/reviews`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ bookingId, rating, comment }),
    });

    if (!response.ok) {
      throw new Error('Failed to submit review');
    }

    return response.json();
  },

  // Get conversation history
  async getConversation(providerId: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/messages/conversation/${providerId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch conversation');
    }

    return response.json();
  },

  // Start call/video session
  async startCommunication(providerId: string, type: 'voice' | 'video') {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/communication/start`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ providerId, type }),
    });

    if (!response.ok) {
      throw new Error('Failed to start communication');
    }

    return response.json();
  }
};

// Card Components
const OngoingServiceCard = ({ data, onClick }: { data: ServiceBooking; onClick: () => void }) => {
  const progress = data.status === 'confirmed' ? 30 : data.status === 'in_progress' ? 60 : 90;
  
  return (
    <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 cursor-pointer hover:shadow-lg transition-shadow" onClick={onClick}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <img 
            src={data.provider.profileImg || `https://placehold.co/56x56/E9D5FF/333333?text=${data.provider.name.charAt(0)}`} 
            alt={data.provider.name} 
            className="w-14 h-14 rounded-full mr-4 object-cover"
            onError={(e) => {
              e.currentTarget.src = `https://placehold.co/56x56/E9D5FF/333333?text=${data.provider.name.charAt(0)}`;
            }}
          />
          <div>
            <div className="flex items-center">
              <h3 className="text-lg font-bold text-gray-800">{data.provider.name}</h3>
              {data.provider.isVerified && (
                <CheckCircle className="h-5 w-5 text-blue-500 ml-2" fill="currentColor"/>
              )}
            </div>
            <p className="text-sm text-gray-500 capitalize">{data.serviceType}</p>
          </div>
        </div>
        <div>
          <p className="text-sm text-gray-500 text-right">Pickup time</p>
          <p className="font-bold text-gray-800 text-right">{data.pickupTime}</p>
        </div>
      </div>
      
      <div className="mb-4">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300" 
            style={{width: `${progress}%`}}
          ></div>
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>Service duration: {data.pickupTime} - {data.dropoffTime}</span>
          <span className={`font-medium ${
            data.status === 'confirmed' ? 'text-blue-600' : 
            data.status === 'in_progress' ? 'text-yellow-600' : 'text-green-600'
          }`}>
            {data.status === 'confirmed' ? 'Confirmed' : 
             data.status === 'in_progress' ? 'In Progress' : 'Completed'}
          </span>
        </div>
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-600 mb-2">Contact service provider</p>
          <div className="flex space-x-3">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                // Handle phone call
              }}
              className="p-3 rounded-full border-2 border-red-200 text-red-500 hover:bg-red-50 transition"
            >
              <Phone className="h-5 w-5"/>
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                // Handle messaging
              }}
              className="p-3 rounded-full border-2 border-green-200 text-green-500 hover:bg-green-50 transition"
            >
              <MessageSquare className="h-5 w-5"/>
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                // Handle video call
              }}
              className="p-3 rounded-full border-2 border-blue-200 text-blue-500 hover:bg-blue-50 transition"
            >
              <Video className="h-5 w-5"/>
            </button>
          </div>
        </div>
        <button className="bg-blue-500 text-white font-bold py-3 px-8 rounded-xl hover:bg-blue-600 transition-colors">
          Details
        </button>
      </div>
    </div>
  );
};

const PendingProductCard = ({ data, onClick }: { data: ProductOrder; onClick: () => void }) => {
  const statuses = ['Order received', 'Order Processing', 'Order Sent out', 'Order Delivered'];
  const currentStatusIndex = statuses.findIndex(status => {
    switch (data.status) {
      case 'pending': return status === 'Order received';
      case 'confirmed': 
      case 'processing': return status === 'Order Processing';
      case 'shipped': return status === 'Order Sent out';
      case 'delivered': return status === 'Order Delivered';
      default: return false;
    }
  }) + 1;

  const mainItem = data.items[0];
  
  return (
    <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 cursor-pointer hover:shadow-lg transition-shadow" onClick={onClick}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          <img 
            src={mainItem?.product.images[0] || 'https://placehold.co/56x56/DBEAFE/1E40AF?text=Product'} 
            alt={mainItem?.product.name} 
            className="w-14 h-14 rounded-lg mr-4 object-cover bg-gray-100"
            onError={(e) => {
              e.currentTarget.src = 'https://placehold.co/56x56/DBEAFE/1E40AF?text=Product';
            }}
          />
          <div>
            <h3 className="text-lg font-bold text-gray-800">{mainItem?.product.name || 'Product Order'}</h3>
            <p className="text-sm text-gray-500">
              {data.items.length > 1 ? `${data.items.length} items` : `Qty: ${mainItem?.quantity}`} • Order #{data.orderNumber}
            </p>
          </div>
        </div>
        <div>
          <p className="text-sm text-gray-500 text-right">Total</p>
          <p className="font-bold text-gray-800 text-right">${data.pricing.total}</p>
        </div>
      </div>
      
      <div className="mb-4">
        <div className="relative flex items-center justify-between w-full px-2">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -translate-y-1/2">
            <div 
              className="h-1 bg-blue-500 transition-all duration-300" 
              style={{width: `${(currentStatusIndex - 1) * 33.33}%`}}
            ></div>
          </div>
          {statuses.map((status, index) => (
            <div 
              key={status} 
              className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                index < currentStatusIndex ? 'bg-blue-500 border-2 border-white' : 'bg-gray-200'
              }`}
            >
              {index < currentStatusIndex && <Check className="h-5 w-5 text-white"/>}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-2">
          {statuses.map(status => (
            <span key={status} className="text-center max-w-[80px]">{status}</span>
          ))}
        </div>
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-600 mb-2">Delivery to</p>
          <p className="text-sm text-gray-600">{data.shippingAddress.fullName}</p>
          <p className="text-xs text-gray-500">{data.shippingAddress.city}, {data.shippingAddress.state}</p>
        </div>
        <button className="bg-blue-500 text-white font-bold py-3 px-8 rounded-xl hover:bg-blue-600 transition-colors">
          Track
        </button>
      </div>
    </div>
  );
};

const AwaitingSessionCard = ({ data, onClick }: { data: ServiceBooking; onClick: () => void }) => (
  <div className="bg-white rounded-2xl shadow-md p-6 border border-gray-100 cursor-pointer hover:shadow-lg transition-shadow" onClick={onClick}>
    <div className="flex items-start justify-between mb-4">
      <div className="flex items-center">
        <img 
          src={data.provider.profileImg || `https://placehold.co/56x56/E9D5FF/333333?text=${data.provider.name.charAt(0)}`} 
          alt={data.provider.name} 
          className="w-14 h-14 rounded-full mr-4 object-cover"
          onError={(e) => {
            e.currentTarget.src = `https://placehold.co/56x56/E9D5FF/333333?text=${data.provider.name.charAt(0)}`;
          }}
        />
        <div>
          <div className="flex items-center">
            <h3 className="text-lg font-bold text-gray-800">{data.provider.name}</h3>
            {data.provider.isVerified && (
              <CheckCircle className="h-5 w-5 text-blue-500 ml-2" fill="currentColor"/>
            )}
          </div>
          <p className="text-sm text-gray-500 capitalize">{data.serviceType}</p>
        </div>
      </div>
      <span className="bg-yellow-100 text-yellow-700 text-xs font-semibold px-3 py-1.5 rounded-full">
        Awaiting confirmation
      </span>
    </div>
    
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">Requested time: <span className="font-bold text-gray-800">{data.pickupTime} on {data.pickupDate}</span></p>
        <p className="text-sm text-gray-500">Service duration: <span className="font-bold text-gray-800">{data.pickupTime} - {data.dropoffTime}</span></p>
      </div>
      <button className="bg-blue-500 text-white font-bold py-3 px-8 rounded-xl hover:bg-blue-600 transition-colors">
        Details
      </button>
    </div>
  </div>
);

// Empty State Component
const EmptyState: React.FC<EmptyStateProps> = ({ 
  icon: Icon, 
  title, 
  description, 
  actionButton 
}) => (
  <div className="text-center py-12">
    <Icon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
    <h3 className="text-xl font-semibold text-gray-600 mb-2">{title}</h3>
    <p className="text-gray-500 mb-6">{description}</p>
    {actionButton}
  </div>
);

// Track Service Page Component
const TrackServicePage = ({ 
  serviceData, 
  onViewProfile, 
  onReleasePayment, 
  onCommunication, 
  onBack 
}: {
  serviceData: ServiceBooking | null;
  onViewProfile: () => void;
  onReleasePayment: () => void;
  onCommunication: (type: 'voice' | 'video' | 'message') => void;
  onBack: () => void;
}) => {
  if (!serviceData) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <Loader className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 ml-4">Track service</h1>
      </header>
      
      <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">
        <div>
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-gray-500 mb-2">Service provider details</p>
              <div className="flex items-center">
                <img 
                  src={serviceData.provider.profileImg || `https://placehold.co/48x48/E9D5FF/333333?text=${serviceData.provider.name.charAt(0)}`} 
                  alt={serviceData.provider.name} 
                  className="w-12 h-12 rounded-full mr-3 object-cover"
                  onError={(e) => {
                    e.currentTarget.src = `https://placehold.co/48x48/E9D5FF/333333?text=${serviceData.provider.name.charAt(0)}`;
                  }}
                />
                <div>
                  <p className="font-bold text-gray-800">Name</p>
                  <p className="text-gray-600">{serviceData.provider.name}</p>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-2">Service</p>
              <p className="font-bold text-gray-800 capitalize">{serviceData.serviceType}</p>
            </div>
          </div>
          
          <div className="flex items-center justify-between mt-4">
            <div className="flex space-x-3">
              <button 
                onClick={() => onCommunication('voice')}
                className="p-3 rounded-full border-2 border-red-200 text-red-500 hover:bg-red-50 transition"
                title="Voice call"
              >
                <Phone className="h-5 w-5"/>
              </button>
              <button 
                onClick={() => onCommunication('message')}
                className="p-3 rounded-full border-2 border-green-200 text-green-500 hover:bg-green-50 transition"
                title="Send message"
              >
                <MessageSquare className="h-5 w-5"/>
              </button>
              <button 
                onClick={() => onCommunication('video')}
                className="p-3 rounded-full border-2 border-blue-200 text-blue-500 hover:bg-blue-50 transition"
                title="Video call"
              >
                <Video className="h-5 w-5"/>
              </button>
            </div>
            <button 
              onClick={onViewProfile} 
              className="bg-white border-2 border-gray-200 text-gray-700 font-bold py-2 px-6 rounded-full hover:bg-gray-100 transition"
            >
              View profile
            </button>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <p className="font-semibold text-gray-700 mb-2">Pick up date and time</p>
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <Calendar className="h-5 w-5 text-gray-500 mr-2"/>
              <span>{serviceData.pickupDate}</span>
            </div>
            <div className="flex items-center">
              <Clock className="h-5 w-5 text-gray-500 mr-2"/>
              <span>{serviceData.pickupTime}</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 rounded-lg p-4">
          <p className="font-semibold text-gray-700 mb-2">Drop off date and time</p>
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <Calendar className="h-5 w-5 text-gray-500 mr-2"/>
              <span>{serviceData.dropoffDate}</span>
            </div>
            <div className="flex items-center">
              <Clock className="h-5 w-5 text-gray-500 mr-2"/>
              <span>{serviceData.dropoffTime}</span>
            </div>
          </div>
        </div>

        {/* Live Map Integration */}
        <div className="h-48 bg-gray-200 rounded-lg flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-green-100 flex items-center justify-center">
            <div className="text-center">
              <MapPin className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">Live tracking map</p>
              <p className="text-xs text-gray-500">Google Maps integration</p>
            </div>
          </div>
          <div className="absolute bottom-4 bg-white/90 backdrop-blur-sm rounded-full py-2 px-4 shadow-lg font-semibold">
            <div className="flex items-center">
              <div className={`w-2 h-2 rounded-full mr-2 ${
                serviceData.status === 'confirmed' ? 'bg-blue-500' : 
                serviceData.status === 'in_progress' ? 'bg-yellow-500' : 'bg-green-500'
              }`}></div>
              {serviceData.currentLocation || 'Location updating...'}
            </div>
          </div>
        </div>

        {/* Payment Release Button */}
        {serviceData.status === 'completed' && serviceData.paymentStatus === 'paid' && (
          <button 
            onClick={onReleasePayment} 
            className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl hover:bg-blue-700 transition"
          >
            Release payment
          </button>
        )}

        {/* Service Status Display */}
        <div className="text-center">
          <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
            serviceData.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
            serviceData.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
            serviceData.status === 'in_progress' ? 'bg-orange-100 text-orange-700' :
            serviceData.status === 'completed' ? 'bg-green-100 text-green-700' :
            'bg-red-100 text-red-700'
          }`}>
            {serviceData.status === 'pending' ? 'Awaiting Confirmation' :
             serviceData.status === 'confirmed' ? 'Service Confirmed' :
             serviceData.status === 'in_progress' ? 'Service In Progress' :
             serviceData.status === 'completed' ? 'Service Completed' :
             'Service Cancelled'}
          </span>
        </div>
      </div>
    </div>
  );
};

// Service Provider Profile Component
const ServiceProviderProfile = ({ 
  provider, 
  onBack, 
  onCommunication 
}: { 
  provider: ServiceBooking['provider'] | null; 
  onBack: () => void; 
  onCommunication: (type: 'voice' | 'video' | 'message') => void; 
}) => {
  if (!provider) return null;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 ml-4">Service profile</h1>
      </header>
      
      <div className="bg-white rounded-2xl shadow-xl p-6 text-center">
        <img 
          src={provider.profileImg || `https://placehold.co/96x96/E9D5FF/333333?text=${provider.name.charAt(0)}`} 
          alt={provider.name} 
          className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-blue-100 object-cover"
          onError={(e) => {
            e.currentTarget.src = `https://placehold.co/96x96/E9D5FF/333333?text=${provider.name.charAt(0)}`;
          }}
        />
        <div className="flex items-center justify-center">
          <h2 className="text-2xl font-bold text-gray-800">{provider.name}</h2>
          {provider.isVerified && (
            <CheckCircle className="h-6 w-6 text-blue-500 ml-2" fill="currentColor" />
          )}
        </div>
        <p className="text-gray-500 mb-1">{provider.location}</p>
        <div className="flex items-center justify-center mb-6">
          <div className="flex items-center">
            {[...Array(5)].map((_, i) => (
              <Star 
                key={i} 
                className={`h-4 w-4 ${
                  i < Math.round(provider.rating || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'
                }`} 
              />
            ))}
            <span className="ml-2 text-sm text-gray-600">({provider.rating || 0})</span>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-bold text-gray-700 mb-3 text-left">Contact provider</h3>
          <div className="flex space-x-3 mb-3">
            <button 
              onClick={() => onCommunication('message')}
              className="flex-1 bg-blue-100 text-blue-700 font-bold py-3 rounded-xl hover:bg-blue-200 transition flex items-center justify-center"
            >
              <MessageSquare className="h-5 w-5 mr-2"/>
              Send message
            </button>
            <button 
              onClick={() => onCommunication('voice')}
              className="p-3 bg-red-100 text-red-700 rounded-xl hover:bg-red-200 transition"
            >
              <Phone className="h-5 w-5"/>
            </button>
            <button 
              onClick={() => onCommunication('video')}
              className="p-3 bg-green-100 text-green-700 rounded-xl hover:bg-green-200 transition"
            >
              <Video className="h-5 w-5"/>
            </button>
          </div>
          <div className="flex items-center text-gray-600 text-left">
            <Mail className="h-5 w-5 mr-2"/>
            <span>{provider.email}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// Payment Released Page Component
const PaymentReleasedPage = ({ onRate }: { onRate: () => void }) => (
  <div className="min-h-screen flex items-center justify-center p-4">
    <div className="w-full max-w-md text-center bg-white rounded-2xl shadow-xl p-8">
      <CheckCircle className="h-16 w-16 text-blue-500 mx-auto mb-6"/>
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Payment Released!</h1>
      <p className="text-gray-600 mb-8">Funds have been successfully released to the service provider</p>
      <button 
        onClick={onRate} 
        className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition"
      >
        Rate & Review service
      </button>
    </div>
  </div>
);

// Rate and Review Modal Component
const RateAndReviewModal = ({ 
  providerName, 
  onSubmit, 
  onBack 
}: { 
  providerName: string; 
  onSubmit: (rating: number, comment: string) => void; 
  onBack: () => void; 
}) => {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }
    
    setSubmitting(true);
    try {
      await onSubmit(rating, review);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 relative">
        <button 
          onClick={onBack} 
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100"
          disabled={submitting}
        >
          <X className="h-5 w-5"/>
        </button>
        
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Rate {providerName}&apos;s service</h2>
        <p className="text-gray-600 mb-6">How was your experience with this service provider?</p>
        
        <div className="flex items-center justify-center my-6">
          {[...Array(5)].map((_, index) => (
            <Star 
              key={index} 
              onClick={() => setRating(index + 1)} 
              className={`h-10 w-10 cursor-pointer transition-colors ${
                index < rating ? 'text-yellow-400 fill-current' : 'text-gray-300 hover:text-yellow-200'
              }`} 
            />
          ))}
        </div>
        
        <label className="font-semibold text-gray-700 mb-2 block">Write a review (optional)</label>
        <textarea 
          value={review} 
          onChange={(e) => setReview(e.target.value)} 
          className="w-full h-28 bg-gray-100 rounded-lg p-3 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none" 
          placeholder="Share your experience with this service provider..."
          disabled={submitting}
        />
        
        <button 
          onClick={handleSubmit} 
          disabled={submitting || rating === 0}
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition mt-4 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {submitting ? (
            <>
              <Loader className="h-5 w-5 animate-spin mr-2" />
              Submitting...
            </>
          ) : (
            'Submit Review'
          )}
        </button>
        
        <button 
          onClick={() => alert('Report functionality would be implemented here')}
          className="w-full text-red-500 font-semibold mt-4 py-2"
          disabled={submitting}
        >
          Report {providerName}
        </button>
      </div>
    </div>
  );
};

// Track Product Page Component  
const TrackProductPage = ({ 
  productData, 
  onBack 
}: { 
  productData: ProductOrder | null; 
  onBack: () => void; 
}) => {
  if (!productData) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <Loader className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  const statuses = ['Order received', 'Order Processing', 'Order Sent out', 'Order Delivered'];
  const currentStatusIndex = statuses.findIndex(status => {
    switch (productData.status) {
      case 'pending': return status === 'Order received';
      case 'confirmed': 
      case 'processing': return status === 'Order Processing';
      case 'shipped': return status === 'Order Sent out';
      case 'delivered': return status === 'Order Delivered';
      default: return false;
    }
  }) + 1;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
      <header className="flex items-center mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 ml-4">Track Order</h1>
      </header>
      
      <div className="bg-white rounded-2xl shadow-xl p-6 space-y-6">
        <div>
          <p className="text-sm text-gray-500 mb-2">Order details</p>
          <div className="flex justify-between items-center">
            <div>
              <p className="font-bold text-gray-800">Order #{productData.orderNumber}</p>
              <p className="text-gray-600">{productData.items.length} item(s)</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Total amount</p>
              <p className="font-bold text-gray-800">${productData.pricing.total}</p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-bold text-gray-700">Items ordered</h3>
          {productData.items.map((item, index) => (
            <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
              <img 
                src={item.product.images[0] || 'https://placehold.co/48x48/DBEAFE/1E40AF?text=Product'} 
                alt={item.product.name} 
                className="w-12 h-12 rounded-lg mr-3 object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://placehold.co/48x48/DBEAFE/1E40AF?text=Product';
                }}
              />
              <div className="flex-grow">
                <p className="font-semibold text-gray-800">{item.product.name}</p>
                <p className="text-sm text-gray-600">Qty: {item.quantity} • ${item.unitPrice} each</p>
              </div>
              <p className="font-bold text-gray-800">${(item.quantity * item.unitPrice).toFixed(2)}</p>
            </div>
          ))}
        </div>

        <div>
          <h3 className="font-bold text-gray-700 mb-4">Order progress</h3>
          <div className="space-y-4">
            {statuses.map((status, index) => (
              <div key={status} className="flex">
                <div className="flex flex-col items-center mr-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    index < currentStatusIndex ? 'bg-blue-500' : 'bg-gray-200'
                  }`}>
                    {index < currentStatusIndex ? <Check className="h-5 w-5 text-white"/> : null}
                  </div>
                  {index < statuses.length - 1 && (
                    <div className={`w-0.5 h-8 transition-colors ${
                      index < currentStatusIndex - 1 ? 'bg-blue-500' : 'bg-gray-200'
                    }`}></div>
                  )}
                </div>
                <div className="flex-grow">
                  <p className={`font-semibold ${
                    index < currentStatusIndex ? 'text-gray-800' : 'text-gray-400'
                  }`}>
                    {status}
                  </p>
                  {index === currentStatusIndex - 1 && (
                    <p className="text-sm text-blue-600 font-medium">Current status</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Map */}
        <div className="h-48 bg-gray-200 rounded-lg flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-100 to-blue-100 flex items-center justify-center">
            <div className="text-center">
              <Truck className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-700">Delivery tracking</p>
              <p className="text-xs text-gray-500">Live location updates</p>
            </div>
          </div>
          <div className="absolute bottom-4 bg-white/90 backdrop-blur-sm rounded-full py-2 px-4 shadow-lg font-semibold flex items-center">
            <MapPin className="h-5 w-5 mr-2 text-blue-500"/>
            {productData.shippingAddress.city}, {productData.shippingAddress.state}
          </div>
        </div>

        {/* Delivery Information */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="font-bold text-gray-700 mb-2">Delivery information</h3>
          <div className="space-y-1">
            <p className="text-sm text-gray-600">
              <span className="font-medium">Delivering to:</span> {productData.shippingAddress.fullName}
            </p>
            <p className="text-sm text-gray-600">
              <span className="font-medium">Address:</span> {productData.shippingAddress.street}, {productData.shippingAddress.city}, {productData.shippingAddress.state}
            </p>
            {productData.shipping.trackingNumber && (
              <p className="text-sm text-gray-600">
                <span className="font-medium">Tracking #:</span> {productData.shipping.trackingNumber}
              </p>
            )}
            {productData.shipping.estimatedDelivery && (
              <p className="text-sm text-gray-600">
                <span className="font-medium">Estimated delivery:</span> {new Date(productData.shipping.estimatedDelivery).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        {/* Payment Status */}
        <div className="flex justify-between items-center bg-green-50 rounded-lg p-4">
          <span className="font-semibold text-gray-700">Payment Status</span>
          <span className={`font-bold ${
            productData.paymentStatus === 'paid' ? 'text-green-600' : 
            productData.paymentStatus === 'pending' ? 'text-yellow-600' : 'text-red-600'
          }`}>
            {productData.paymentStatus === 'paid' ? 'PAID' : 
             productData.paymentStatus === 'pending' ? 'PENDING' : 'REFUNDED'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4">
          <button className="flex-1 bg-white border-2 border-gray-200 text-gray-700 font-bold py-3 rounded-xl hover:bg-gray-100 transition">
            Contact Support
          </button>
          {productData.status !== 'delivered' && productData.status !== 'cancelled' && (
            <button className="flex-1 bg-red-100 text-red-700 font-bold py-3 rounded-xl hover:bg-red-200 transition">
              Cancel Order
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Track Main Page Component
const TrackMainPage: React.FC<TrackMainPageProps> = ({ 
  data, 
  totalPurchases, 
  ongoingPurchases, 
  activeTab, 
  setActiveTab, 
  onServiceClick, 
  onProductClick, 
  loading, 
  error, 
  onRetry 
}) => {
  const router = useRouter();
  const tabs = ['All', 'Ongoing Services', 'Pending products', 'Awaiting sessions'];

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center space-y-4">
            <Loader className="h-8 w-8 animate-spin text-blue-500" />
            <p className="text-gray-600">Loading your orders and bookings...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={onRetry}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'ongoing services':
        return data.ongoingServices.length > 0 ? (
          data.ongoingServices.map((booking: ServiceBooking) => (
            <OngoingServiceCard key={booking._id} data={booking} onClick={() => onServiceClick(booking)} />
          ))
        ) : (
          <EmptyState 
            icon={Users}
            title="No ongoing services"
            description="You don't have any active service bookings at the moment."
          />
        );
      case 'pending products':
        return data.pendingProducts.length > 0 ? (
          data.pendingProducts.map((order: ProductOrder) => (
            <PendingProductCard key={order._id} data={order} onClick={() => onProductClick(order)} />
          ))
        ) : (
          <EmptyState 
            icon={Package}
            title="No pending orders"
            description="You don't have any pending product orders."
          />
        );
      case 'awaiting sessions':
        return data.awaitingSessions.length > 0 ? (
          data.awaitingSessions.map((booking: ServiceBooking) => (
            <AwaitingSessionCard key={booking._id} data={booking} onClick={() => onServiceClick(booking)} />
          ))
        ) : (
          <EmptyState 
            icon={Calendar}
            title="No awaiting sessions"
            description="You don't have any sessions waiting to be confirmed."
          />
        );
      case 'all':
      default:
        const hasAnyData = data.ongoingServices.length > 0 || data.pendingProducts.length > 0 || data.awaitingSessions.length > 0;
        
        if (!hasAnyData) {
          return (
            <EmptyState 
              icon={Package}
              title="No orders or bookings yet"
              description="Start shopping or book a service to see your orders here."
              actionButton={
                <div className="flex space-x-4">
                  <button
                    onClick={() => router.push('/dashboard/user/shop')}
                    className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
                  >
                    Shop Products
                  </button>
                  <button
                    onClick={() => router.push('/dashboard/user/services')}
                    className="bg-green-500 text-white px-6 py-2 rounded-lg hover:bg-green-600"
                  >
                    Book Services
                  </button>
                </div>
              }
            />
          );
        }

        return (
          <>
            {data.ongoingServices.length > 0 && (
              <>
                <h2 className="text-xl font-bold text-gray-800 mb-4">Ongoing services</h2>
                {data.ongoingServices.map((booking: ServiceBooking) => (
                  <OngoingServiceCard key={booking._id} data={booking} onClick={() => onServiceClick(booking)} />
                ))}
              </>
            )}
            {data.pendingProducts.length > 0 && (
              <>
                <h2 className="text-xl font-bold text-gray-800 my-4">Pending products</h2>
                {data.pendingProducts.map((order: ProductOrder) => (
                  <PendingProductCard key={order._id} data={order} onClick={() => onProductClick(order)} />
                ))}
              </>
            )}
            {data.awaitingSessions.length > 0 && (
              <>
                <h2 className="text-xl font-bold text-gray-800 my-4">Awaiting sessions</h2>
                {data.awaitingSessions.map((booking: ServiceBooking) => (
                  <AwaitingSessionCard key={booking._id} data={booking} onClick={() => onServiceClick(booking)} />
                ))}
              </>
            )}
          </>
        );
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <header className="flex items-center justify-between mb-6">
        <button 
          onClick={() => router.push('/dashboard/user')}
          className="p-2 rounded-full hover:bg-gray-200 transition"
        >
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Track Purchases</h1>
        <button 
          onClick={() => router.push('/dashboard/user/track/history')}
          className="font-semibold text-blue-600 hover:text-blue-700"
        >
          History
        </button>
      </header>

      <div className="flex items-center space-x-6 text-gray-600 mb-6">
        <p>Total purchases: <span className="font-bold text-gray-800">{totalPurchases}</span></p>
        <p>Ongoing purchases: <span className="font-bold text-gray-800">{ongoingPurchases}</span></p>
      </div>

      <div className="mb-8">
        <div className="flex space-x-2 sm:space-x-4 overflow-x-auto pb-2">
          {tabs.map(tab => (
            <button 
              key={tab} 
              onClick={() => setActiveTab(tab.toLowerCase())}
              className={`px-4 py-2 rounded-full font-semibold text-sm sm:text-base whitespace-nowrap transition-colors ${
                activeTab === tab.toLowerCase() 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-white text-gray-600 hover:bg-blue-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {renderContent()}
      </div>
    </div>
  );
};

// Main Track Flow Component
export default function TrackFlow() {
  const router = useRouter();
  const [view, setView] = useState('trackMain');
  const [activeBooking, setActiveBooking] = useState<ServiceBooking | null>(null);
  const [activeOrder, setActiveOrder] = useState<ProductOrder | null>(null);
  const [serviceBookings, setServiceBookings] = useState<ServiceBooking[]>([]);
  const [productOrders, setProductOrders] = useState<ProductOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  
  // User data for navbar
  const [userData, setUserData] = useState<UserData>({
    id: '', name: '', email: '', avatar: null, role: '',
    location: '', notificationCount: 0, pet: { name: '', profileImageUrl: '' },
    chatNotifications: 0, cartItems: 0,
  });

  // Load initial data
  useEffect(() => {
    const loadTrackingData = async () => {
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('lucacify-token');
        
        if (!token) {
          router.push('/auth/login');
          return;
        }

        // Validate API URL first
        try {
          api.getApiUrl();
        } catch (err) {
          console.error('API URL configuration error:', err);
          setError('API configuration missing. Please check your .env.local file');
          return;
        }

        // Load user dashboard data, bookings and orders concurrently
        const [dashboardRes, bookingsRes, ordersRes] = await Promise.allSettled([
          api.getUserDashboard(),
          api.getServiceBookings(),
          api.getOrders(),
        ]);

        // Handle dashboard data
        if (dashboardRes.status === 'fulfilled') {
          const data = dashboardRes.value;
          setUserData({
            id: data.user.id,
            name: data.user.name || 'User',
            email: data.user.email || '',
            avatar: data.user.avatar,
            role: data.user.role || 'user',
            location: data.user.location || 'Ikeja, Lagos',
            notificationCount: data.counts.notifications || 0,
            pet: {
              name: data.pets[0]?.name || 'No pet yet',
              profileImageUrl: data.pets[0]?.image_url || 'https://placehold.co/40x40/A8D5BA/333333?text=P',
            },
            chatNotifications: data.counts.chatNotifications || 0,
            cartItems: data.counts.cartItems || 0,
          });
        } else {
          console.error('Failed to load user dashboard data:', dashboardRes.reason);
          // Try to get pet name from localStorage as fallback
          const petName = localStorage.getItem('selectedPetName');
          if (petName) {
            setUserData(prev => ({ ...prev, pet: { ...prev.pet, name: petName } }));
          }
          
          // Check for authentication error
          if (dashboardRes.status === 'rejected' && dashboardRes.reason instanceof Error && dashboardRes.reason.message.includes('Authentication failed')) {
            router.push('/auth/login');
            return;
          }
        }

        // Handle bookings data
        if (bookingsRes.status === 'fulfilled' && bookingsRes.value.success) {
          setServiceBookings(bookingsRes.value.data || []);
        } else {
          console.error('Failed to load bookings:', bookingsRes.status === 'rejected' ? bookingsRes.reason : 'Unknown error');
        }

        // Handle orders data
        if (ordersRes.status === 'fulfilled' && ordersRes.value.success) {
          setProductOrders(ordersRes.value.data || []);
        } else {
          console.error('Failed to load orders:', ordersRes.status === 'rejected' ? ordersRes.reason : 'Unknown error');
        }

      } catch (err) {
        console.error('Failed to load tracking data:', err);
        setError('Failed to load tracking data. Please try again.');
        
        // Check for authentication error
        if (err instanceof Error && err.message.includes('Authentication failed')) {
          router.push('/auth/login');
        }
      } finally {
        setLoading(false);
      }
    };

    loadTrackingData();
  }, [router]);

  // Navigation handlers
  const navigateToBookingDetail = async (booking: ServiceBooking) => {
    try {
      const trackingData = await api.trackBooking(booking._id);
      if (trackingData.success) {
        setActiveBooking({ ...booking, ...trackingData.data });
        setView('trackService');
      }
    } catch (error) {
      console.error('Failed to load booking details:', error);
      setActiveBooking(booking);
      setView('trackService');
    }
  };

  const navigateToOrderDetail = async (order: ProductOrder) => {
    try {
      const trackingData = await api.trackOrder(order._id);
      if (trackingData.success) {
        setActiveOrder({ ...order, ...trackingData.data });
        setView('trackProduct');
      }
    } catch (error) {
      console.error('Failed to load order details:', error);
      setActiveOrder(order);
      setView('trackProduct');
    }
  };

  const handleReleasePayment = async () => {
    if (!activeBooking) return;
    
    try {
      await api.releasePayment(activeBooking._id);
      setView('paymentReleased');
    } catch (error) {
      console.error('Failed to release payment:', error);
      alert('Failed to release payment. Please try again.');
    }
  };

  const handleSubmitReview = async (rating: number, comment: string) => {
    if (!activeBooking) return;
    
    try {
      await api.submitReview(activeBooking._id, rating, comment);
      // Update booking status
      setActiveBooking({ ...activeBooking, paymentStatus: 'released' });
      setView('trackMain');
      alert('Review submitted successfully!');
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert('Failed to submit review. Please try again.');
    }
  };

  const handleCommunication = async (type: 'voice' | 'video' | 'message') => {
    if (!activeBooking?.provider) return;
    
    try {
      if (type === 'message') {
        // Navigate to messaging interface
        router.push(`/dashboard/user/messages?provider=${activeBooking.provider._id}`);
      } else {
        // Start voice/video call
        const response = await api.startCommunication(activeBooking.provider._id, type);
        if (response.success) {
          // Handle call initiation (integrate with WebRTC or third-party service)
          window.open(response.data.callUrl, '_blank');
        }
      }
    } catch (error) {
      console.error('Failed to start communication:', error);
      alert('Communication feature temporarily unavailable.');
    }
  };

  // Handle user data updates from navbar (including tab changes)
  const handleUserDataUpdate = (updatedUserData: UserData) => {
    setUserData(updatedUserData);
  };

  // Filter data based on active tab
  const filteredData = useMemo(() => {
    const ongoingServices = serviceBookings.filter(booking => 
      ['confirmed', 'in_progress'].includes(booking.status)
    );
    
    const pendingProducts = productOrders.filter(order => 
      ['pending', 'confirmed', 'processing', 'shipped'].includes(order.status)
    );
    
    const awaitingSessions = serviceBookings.filter(booking => 
      booking.status === 'pending'
    );

    switch (activeTab) {
      case 'ongoing services':
        return { ongoingServices, pendingProducts: [], awaitingSessions: [] };
      case 'pending products':
        return { ongoingServices: [], pendingProducts, awaitingSessions: [] };
      case 'awaiting sessions':
        return { ongoingServices: [], pendingProducts: [], awaitingSessions };
      case 'all':
      default:
        return { ongoingServices, pendingProducts, awaitingSessions };
    }
  }, [serviceBookings, productOrders, activeTab]);

  // Calculate totals
  const totalPurchases = serviceBookings.length + productOrders.length;
  const ongoingPurchases = filteredData.ongoingServices.length + filteredData.pendingProducts.length;

  // Render current view
  const renderView = () => {
    switch (view) {
      case 'trackService':
        return <TrackServicePage 
          serviceData={activeBooking} 
          onViewProfile={() => setView('serviceProfile')} 
          onReleasePayment={handleReleasePayment}
          onCommunication={handleCommunication}
          onBack={() => setView('trackMain')} 
        />;
      case 'serviceProfile':
        return <ServiceProviderProfile 
          provider={activeBooking?.provider || null} 
          onBack={() => setView('trackService')} 
          onCommunication={handleCommunication}
        />;
      case 'trackProduct':
        return <TrackProductPage 
          productData={activeOrder} 
          onBack={() => setView('trackMain')} 
        />;
      case 'paymentReleased':
        return <PaymentReleasedPage 
          onRate={() => setView('rateAndReview')} 
        />;
      case 'rateAndReview':
        return <RateAndReviewModal 
          providerName={activeBooking?.provider?.name || ''} 
          onSubmit={handleSubmitReview} 
          onBack={() => setView('paymentReleased')} 
        />;
      case 'trackMain':
      default:
        return <TrackMainPage 
          data={filteredData}
          totalPurchases={totalPurchases}
          ongoingPurchases={ongoingPurchases}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onServiceClick={navigateToBookingDetail}
          onProductClick={navigateToOrderDetail}
          loading={loading}
          error={error}
          onRetry={() => window.location.reload()}
        />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNavbar 
        userData={userData} 
        onUserDataUpdate={handleUserDataUpdate}
      />
      {renderView()}
    </div>
  );
}