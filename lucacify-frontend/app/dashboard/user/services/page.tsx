'use client'

import React, { useEffect, useState } from 'react';
import { ChevronLeft, Loader, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

// Define service interface
interface Service {
  _id: string;
  name: string;
  icon: string;
  slug: string;
  bgColor: string;
  textColor: string;
  pricing?: {
    startingPrice: number;
    priceUnit: string;
  };
}

// Service icon mapping - Replace these placeholder URLs with actual icon paths
const serviceIconMap: { [key: string]: string } = {
  'Dog walkers': '/icons/dog-walker.png',
  'Pet date': '/icons/pet-date.png', 
  'Dog sitters': '/icons/dog-sitter.png',
  'Trainer': '/icons/trainer.png',
  'Vets': '/icons/vet.png',
  'Grooming': '/icons/grooming.png',
  'Boarding': '/icons/boarding.png',
  'Pet care givers': '/icons/pet-care.png',
  'Dog sellers': '/icons/dog-seller.png'
};

// Background colors for each service type
const serviceBgColors: { [key: string]: string } = {
  'Dog walkers': 'bg-orange-100/70',
  'Pet date': 'bg-red-100/70',
  'Dog sitters': 'bg-yellow-100/70', 
  'Trainer': 'bg-purple-100/70',
  'Vets': 'bg-teal-100/70',
  'Grooming': 'bg-blue-100/70',
  'Boarding': 'bg-green-100/70',
  'Pet care givers': 'bg-pink-100/70',
  'Dog sellers': 'bg-indigo-100/70'
};

// Text colors for each service type
const serviceTextColors: { [key: string]: string } = {
  'Dog walkers': 'text-orange-800',
  'Pet date': 'text-red-800',
  'Dog sitters': 'text-yellow-800',
  'Trainer': 'text-purple-800', 
  'Vets': 'text-teal-800',
  'Grooming': 'text-blue-800',
  'Boarding': 'text-green-800',
  'Pet care givers': 'text-pink-800',
  'Dog sellers': 'text-indigo-800'
};

export default function ServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch services from API
  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/services`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch services');
        }

        const data = await response.json();
        
        if (data.success) {
          setServices(data.data);
        } else {
          throw new Error(data.message || 'Failed to load services');
        }
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
        console.error('Failed to fetch services:', err);
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchServices();
  }, []);

  // Handle service click - Updated to use your existing API
  const handleServiceClick = async (service: Service) => {
    try {
      const token = localStorage.getItem('lucacify-token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/services/${service.slug}/providers`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.success && data.data && data.data.length > 0) {
          // Has providers - navigate to providers list
          router.push(`/dashboard/user/services/${service.slug}/providers`);
        } else {
          // No providers - show user-friendly message with support option
          showNoProvidersDialog(service.name, data.message || `No ${service.name} providers available yet`);
        }
      } else {
        // API error - show fallback message
        showNoProvidersDialog(service.name, `Unable to load ${service.name} providers`);
      }
    } catch (err) {
      console.error('Error checking service providers:', err);
      showNoProvidersDialog(service.name, `Error loading ${service.name} providers`);
    }
  };

  // Enhanced no providers dialog
  const showNoProvidersDialog = (serviceName: string, message: string) => {
    const userChoice = confirm(
      `${message}\n\n` +
      `Would you like to:\n` +
      `• Contact support for more information\n` +
      `• Request ${serviceName} service in your area\n\n` +
      `Click OK to go to Support, or Cancel to continue browsing.`
    );
    
    if (userChoice) {
      router.push('/dashboard/user/support');
    }
  };

  // Handle back navigation
  const handleBack = () => {
    router.back();
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen w-full bg-blue-50 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <Loader className="h-8 w-8 animate-spin text-blue-500" />
          <p className="text-gray-600">Loading services...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen w-full bg-blue-50 flex items-center justify-center">
        <div className="text-center p-6">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-blue-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        
        {/* Page Header */}
        <header className="flex items-center mb-8">
          <button 
            onClick={handleBack}
            className="p-2 rounded-full bg-white shadow-sm hover:bg-gray-100 transition"
          >
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 ml-4">
            Services
          </h1>
          <div className="ml-auto text-sm text-gray-500">
            All services
          </div>
        </header>

        {/* Services Grid */}
        {services.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No services available at the moment.</p>
            <p className="text-gray-400 text-sm mt-2">Please check back later.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {services.map((service) => {
              // Get the background and text colors, fallback to defaults
              const bgColor = serviceBgColors[service.name] || service.bgColor || 'bg-gray-100/70';
              const textColor = serviceTextColors[service.name] || service.textColor || 'text-gray-800';
              const iconPath = serviceIconMap[service.name] || '/icons/default-service.png';
              
              return (
                <button
                  key={service._id}
                  onClick={() => handleServiceClick(service)}
                  className={`flex items-center p-4 rounded-2xl shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${bgColor}`}
                >
                  {/* Service Icon */}
                  <img 
                    src={iconPath}
                    alt={`${service.name} icon`}
                    className="w-12 h-12 rounded-full mr-4"
                    onError={(e) => {
                      // Fallback to placeholder if image fails to load
                      e.currentTarget.src = `https://placehold.co/48x48/E5E7EB/6B7280?text=${service.name.charAt(0)}`;
                    }}
                  />
                  
                  {/* Service Name */}
                  <span className={`text-base font-bold ${textColor}`}>
                    {service.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        
      </div>
    </div>
  );
}