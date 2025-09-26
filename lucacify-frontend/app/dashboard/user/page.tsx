'use client'
import SettingsModal from '@/components/modals/SettingsModal';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Bell, Search, Home, Users, ShoppingBag, Compass, Heart, Bone, PawPrint, Stethoscope, X, User, MessageSquare, ShoppingCart, LifeBuoy, Settings, LogOut, Wallet, Shield } from 'lucide-react';
import { LucideProps } from 'lucide-react';
import { ForwardRefExoticComponent, RefAttributes } from 'react';
import DashboardNavbar from '@/components/common/DashboardNavbar';
import { useMessaging } from '@/hooks/useMessaging';

interface Service {
  name: string;
  icon: ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>>;
  bgColor: string;
  textColor: string;
  slug?: string;
}

// Add wallet balance to UserData interface:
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
  bookings: number;
  walletBalance?: number; // NEW WALLET BALANCE FIELD
}

export default function UserDashboard() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const { totalUnreadCount, isConnected, connect } = useMessaging();
  const [userData, setUserData] = useState<UserData>({
    id: '',
    name: '',
    email: '',
    avatar: null,
    role: '',
    location: '',
    notificationCount: 0,
    pet: {
      name: '',
      profileImageUrl: '',
    },
    chatNotifications: 0,
    cartItems: 0,
    bookings: 0,
  });

  // Fallback services
  const defaultServices: Service[] = [
    { name: 'Trainer', icon: Bone, bgColor: 'bg-purple-100/70', textColor: 'text-purple-600' },
    { name: 'Pet date', icon: Heart, bgColor: 'bg-red-100/70', textColor: 'text-red-600' },
    { name: 'Dog sitters', icon: Users, bgColor: 'bg-yellow-100/70', textColor: 'text-yellow-600' },
    { name: 'Dog walkers', icon: PawPrint, bgColor: 'bg-orange-100/70', textColor: 'text-orange-600' },
    { name: 'Vets', icon: Stethoscope, bgColor: 'bg-teal-100/70', textColor: 'text-teal-600' },
    { name: 'Grooming', icon: PawPrint, bgColor: 'bg-blue-100/70', textColor: 'text-blue-600' },
    { name: 'Boarding', icon: Home, bgColor: 'bg-green-100/70', textColor: 'text-green-600' },
    { name: 'Pet care givers', icon: Users, bgColor: 'bg-pink-100/70', textColor: 'text-pink-600' },
  ];

// Update the menuItems array to include all navigation items from navbar:
const menuItems = [
  // Navigation Items (from navbar)
  { name: 'Overview', icon: Home, action: () => router.push('/dashboard/user'), section: 'navigation' },
  { name: 'Services', icon: Users, action: () => router.push('/dashboard/user/services'), section: 'navigation' },
  { name: 'Shop', icon: ShoppingBag, action: () => router.push('/dashboard/user/shop'), section: 'navigation' },
  { name: 'Track', icon: Compass, action: () => router.push('/dashboard/user/track'), section: 'navigation' },
  { name: 'Messages', icon: MessageSquare, count: userData.chatNotifications, action: () => router.push('/dashboard/user/messages'), section: 'navigation' },
  { name: 'Support', icon: LifeBuoy, action: () => router.push('/dashboard/user/support'), section: 'navigation' },
  
  // Profile Items (from original dashboard)
  { name: 'Profile', icon: User, action: () => router.push('/dashboard/user/profile'), section: 'profile' },
  { name: 'My Pets', icon: PawPrint, action: () => router.push('/dashboard/user/pets'), section: 'profile' },
  { name: 'Wallet', icon: Wallet, action: () => router.push('/dashboard/user/wallet'), section: 'profile' },
  { name: 'Cart', icon: ShoppingCart, count: userData.cartItems, action: () => router.push('/dashboard/user/shop?view=cart'), section: 'profile' },
  { name: 'Settings', icon: Settings, action: () => setIsSettingsModalOpen(true), section: 'profile' },
];

  // Helper function to map icon strings to components
  const getIconComponent = (iconName: string): ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> => {
    const iconMap: { [key: string]: ForwardRefExoticComponent<Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>> } = {
      'Heart': Heart,
      'Bone': Bone,
      'PawPrint': PawPrint,
      'Stethoscope': Stethoscope,
      'Home': Home,
      'Users': Users,
    };
    return iconMap[iconName] || PawPrint;
  };

// Initialize messaging connection
useEffect(() => {
  if (!isConnected) {
    connect();
  }
}, [isConnected, connect]);

// Fixed useEffect for fetching dashboard data
useEffect(() => {
const fetchDashboardData = async () => {
  try {
    setLoading(true);
    const token = localStorage.getItem('lucacify-token');

    if (!token) {
      window.location.href = '/auth/login';
      return;
    }

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
    
    if (!apiUrl) {
      console.error('API URL is not configured. Please check your .env.local file');
      throw new Error('API configuration missing');
    }

    console.log('Making request to:', `${apiUrl}/api/user/dashboard`);
    console.log('Making wallet request to:', `${apiUrl}/api/wallet`);

    // Fetch both dashboard data and wallet data
    const [dashboardResponse, walletResponse] = await Promise.allSettled([
      fetch(`${apiUrl}/api/user/dashboard`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      }),
      fetch(`${apiUrl}/api/wallet`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      })
    ]);

    console.log('Dashboard response status:', 
      dashboardResponse.status, 
      dashboardResponse.status === 'fulfilled' ? dashboardResponse.value.status : 'Promise rejected'
    );
    console.log('Wallet response status:', 
      walletResponse.status, 
      walletResponse.status === 'fulfilled' ? walletResponse.value.status : 'Promise rejected'
    );

    // Handle dashboard response - this is the critical one
    if (dashboardResponse.status === 'fulfilled' && dashboardResponse.value.ok) {
      const data = await dashboardResponse.value.json();
      let walletBalance = 0;

      // Handle wallet response if successful (wallet is optional)
      if (walletResponse.status === 'fulfilled' && walletResponse.value.ok) {
        try {
          const walletData = await walletResponse.value.json();
          if (walletData.success && walletData.data && walletData.data.wallet) {
            walletBalance = walletData.data.wallet.balance || 0;
          }
          console.log('Wallet data loaded successfully:', walletBalance);
        } catch (walletError) {
          console.log('Wallet data parsing failed, wallet might not be set up yet:', walletError);
          walletBalance = 0;
        }
      } else {
        // Wallet endpoint doesn't exist or user hasn't set up wallet yet - this is OK
        if (walletResponse.status === 'fulfilled') {
          console.log(`Wallet not available (${walletResponse.value.status}), defaulting to 0 balance`);
        } else {
          console.log('Wallet request failed, defaulting to 0 balance');
        }
        walletBalance = 0;
      }

      setUserData({
        id: data.user.id,
        name: data.user.name || 'User',
        email: data.user.email || '',
        avatar: data.user.avatar,
        role: data.user.role || 'user',
        location: data.user.location || 'Ikeja, Lagos',
        notificationCount: data.counts?.notifications || 0,
        pet: {
          name: data.pets?.[0]?.name || 'No pet yet',
          profileImageUrl: data.pets?.[0]?.image_url || `https://placehold.co/40x40/A8D5BA/333333?text=${data.pets?.[0]?.name?.charAt(0)?.toUpperCase() || 'P'}`,
        },
        chatNotifications: data.counts?.chatNotifications || 0,
        cartItems: data.counts?.cartItems || 0,
        bookings: data.counts?.bookings || 0,
        walletBalance: walletBalance,
      });

      console.log('Dashboard data loaded successfully');
    } else {
      // Handle dashboard error response
      if (dashboardResponse.status === 'fulfilled' && dashboardResponse.value.status === 401) {
        localStorage.removeItem('lucacify-token');
        window.location.href = '/auth/login';
        return;
      }
      
      const errorMessage = dashboardResponse.status === 'fulfilled' 
        ? `Dashboard API error: ${dashboardResponse.value.status} ${dashboardResponse.value.statusText}`
        : 'Dashboard request failed or was rejected';
        
      throw new Error(errorMessage);
    }
  } catch (err) {
    console.error('Failed to fetch dashboard data:', err);
    const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
    setError(`Failed to load dashboard data: ${errorMessage}`);
    
    // Fallback for pet name
    const petName = localStorage.getItem('selectedPetName');
    if (petName) {
      setUserData(prev => ({ ...prev, pet: { ...prev.pet, name: petName } }));
    }
  } finally {
    setLoading(false);
  }
};
  fetchDashboardData();
}, []);

// Also fix the services fetch
useEffect(() => {
  const fetchServices = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
      
      if (!apiUrl) {
        console.warn('API URL not configured, using default services');
        setServices(defaultServices);
        return;
      }

      console.log('Making request to:', `${apiUrl}/api/services`);

      const response = await fetch(`${apiUrl}/api/services`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const limitedServices = data.data.slice(0, 8).map((service: any) => ({
            name: service.name,
            icon: getIconComponent(service.icon),
            bgColor: service.bgColor,
            textColor: service.textColor,
            slug: service.slug,
          }));
          setServices(limitedServices);
        }
      } else {
        throw new Error(`Services API returned ${response.status}`);
      }
    } catch (error) {
      console.error('Failed to fetch services:', error);
      setServices(defaultServices);
    }
  };

  fetchServices();
}, []);

  // Handle service clicks - Updated to use your existing API  
  const handleServiceClick = async (service: Service) => {
    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
      
      // Use service slug or create one from name
      const serviceSlug = service.slug || service.name.toLowerCase().replace(/\s+/g, '-');
      
      const response = await fetch(`${apiUrl}/api/services/${serviceSlug}/providers`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.success && data.data && data.data.length > 0) {
          // Has providers - navigate to services page
          router.push(`/dashboard/user/services/${serviceSlug}`);
        } else {
          // No providers - show user-friendly message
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
      `Would you like to contact support to:\n` +
      `• Get updates when ${serviceName} providers become available\n` +
      `• Request ${serviceName} service in your area\n` +
      `• Ask questions about ${serviceName} services\n\n` +
      `Click OK to go to Support, or Cancel to continue browsing.`
    );
    
    if (userChoice) {
      router.push('/dashboard/user/support');
    }
  };

  // ADDED: Handle notification click
  const handleNotificationClick = () => {
    // Navigate to notifications/messages page
    router.push('/dashboard/user/messages');
  };

  // ADDED: Handle pet image click
  const handlePetImageClick = () => {
    // Navigate to pet management page
    router.push('/dashboard/user/pets');
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('lucacify-token');
    localStorage.removeItem('selectedPetName');
    localStorage.removeItem('selectedPetType');
    window.location.href = '/auth/login';
  };

  // Handle user data updates from navbar
  const handleUserDataUpdate = (updatedUserData: UserData) => {
    setUserData(updatedUserData);
  };

  // Error state
  if (error) {
    return (
      <div className="min-h-screen w-full bg-gray-50">
        <DashboardNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-gray-50 font-sans relative overflow-hidden">
      {/* Loading Overlay */}
      <LoadingOverlay 
        isLoading={loading} 
        message="Loading your dashboard..." 
        size="md"
      />

      {/* Dashboard Navbar */}
      <DashboardNavbar userData={userData} onUserDataUpdate={handleUserDataUpdate} />

      {/* Menu Drawer Overlay */}
      <div
        onClick={() => setIsMenuOpen(false)}
        className={`fixed top-0 left-0 h-full w-full bg-black/40 z-40 transition-opacity duration-300 ${
          isMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      ></div>

      {/* Slide-out Menu - Enhanced with all navigation items and fixed scrolling */}
      <aside
        className={`fixed top-0 left-0 h-full w-3/4 max-w-sm bg-white z-50 transform transition-transform duration-300 ease-in-out ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header with close button */}
          <div className="p-6 border-b border-gray-100">
            <button onClick={() => setIsMenuOpen(false)} className="p-2">
              <X className="h-7 w-7 text-gray-700" />
            </button>
          </div>
          
          {/* Scrollable content */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <nav className="flex flex-col space-y-6">
              {/* Navigation Section */}
              <div>
                <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Navigation</h3>
                <div className="space-y-2">
                  {menuItems.filter(item => item.section === 'navigation').map((item) => (
                    <button 
                      key={item.name} 
                      onClick={() => {
                        setIsMenuOpen(false);
                        if (item.action) item.action();
                      }}
                      className="flex items-center text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                    >
                      <item.icon className="h-6 w-6 mr-4" strokeWidth={1.5} />
                      <span>{item.name}</span>
                      {item.count !== undefined && item.count > 0 && (
                        <span className="ml-auto bg-blue-500 text-white text-sm font-bold rounded-full px-3 py-1">
                          {item.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Profile Section */}
              <div className="border-t border-gray-100 pt-4">
                <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Profile</h3>
                <div className="space-y-2">
                  {menuItems.filter(item => item.section === 'profile').map((item) => (
                    <button 
                      key={item.name} 
                      onClick={() => {
                        setIsMenuOpen(false);
                        if (item.action) item.action();
                      }}
                      className="flex items-center text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                    >
                      <item.icon className="h-6 w-6 mr-4" strokeWidth={1.5} />
                      <span>{item.name}</span>
                      {item.count !== undefined && item.count > 0 && (
                        <span className="ml-auto bg-blue-500 text-white text-sm font-bold rounded-full px-3 py-1">
                          {item.count}
                        </span>
                      )}
                    </button>
                  ))}

                  {/* Admin Panel for admin users */}
                  {userData.role === 'admin' && (
                    <button 
                      onClick={() => {
                        setIsMenuOpen(false);
                        router.push('/admin');
                      }}
                      className="flex items-center text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                    >
                      <Shield className="h-6 w-6 mr-4" strokeWidth={1.5} />
                      <span>Admin Panel</span>
                    </button>
                  )}
                </div>
              </div>
            </nav>
          </div>

          {/* Footer with logout */}
          <div className="p-6 border-t border-gray-100">
            <button onClick={handleLogout} className="flex items-center text-lg text-white bg-red-500 hover:bg-red-600 w-full px-3 py-3 rounded-lg transition-colors duration-150">
              <LogOut className="h-6 w-6 mr-4" strokeWidth={1.5} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      <div className={`p-4 pb-8 transition-transform duration-300 ${isMenuOpen ? 'transform translate-x-12' : ''}`}>
        {/* Top Header */}
        <header className="flex items-center justify-between mb-6">
          <button className="p-2" onClick={() => setIsMenuOpen(true)}>
            <Menu className="h-7 w-7 text-gray-700" />
          </button>
          <div className="flex items-center space-x-3">
            {/* FIXED: Notification bell with click handler */}
            <button 
              onClick={handleNotificationClick}
              className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <Bell className="h-7 w-7 text-gray-700" />
              {userData.notificationCount > 0 && (
                <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center border-2 border-white">
                  {userData.notificationCount}
                </span>
              )}
            </button>
            {/* FIXED: Pet image with click handler */}
            <button onClick={handlePetImageClick} className="hover:opacity-80 transition-opacity">
              <img
                src={userData.pet.profileImageUrl || 'https://placehold.co/40x40/A8D5BA/333333?text=P'}
                alt="Pet"
                className="h-10 w-10 rounded-full object-cover border-2 border-gray-200"
                onError={(e) => { e.currentTarget.src = 'https://placehold.co/40x40/A8D5BA/333333?text=P'; }}
              />
            </button>
          </div>
        </header>

        {/* Greetings */}
        <section className="mb-6">
          <h1 className="text-3xl font-light text-gray-600">Hi {userData.name},</h1>
          <h2 className="text-3xl font-bold text-gray-900">how's your pet doing</h2>
          <div className="flex items-center text-gray-500 mt-1">
            <Home className="h-4 w-4 mr-1" />
            <span>{userData.location}</span>
          </div>
        </section>

        {/* Search */}
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search"
            className="w-full bg-white rounded-full py-4 pl-12 pr-4 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>

        {/* Promo */}
        <div className="bg-gradient-to-r from-green-50 to-blue-100 rounded-3xl p-6 flex items-center justify-between mb-8 overflow-hidden">
          <div>
            <h3 className="text-xl font-bold text-gray-800">Shop quick and easy</h3>
            <p className="text-gray-600 mb-4">for your pets</p>
            <button 
              onClick={() => router.push('/dashboard/user/shop')}
              className="bg-blue-500 text-white font-semibold py-2 px-6 rounded-full hover:bg-blue-600 transition"
            >
              Shop now
            </button>
          </div>
          <img
            src="https://placehold.co/120x90/FFFFFF/333333?text=Pet+Stuff"
            alt="Shop Promo"
            className="-mr-10 -mb-10"
          />
        </div>

        {/* Services Grid */}
        <section>
          <h3 className="text-lg font-bold text-gray-800 mb-4">For your pets</h3>
          <div className="grid grid-cols-4 gap-3 text-center">
            {services.map((service, index) => (
              <button
                key={service.name || index}
                onClick={() => handleServiceClick(service)}
                className={`flex flex-col items-center justify-center p-2 rounded-2xl ${service.bgColor} hover:opacity-80 transition`}
              >
                <div className={`p-3 rounded-full mb-1 ${service.textColor} bg-white/70`}>
                  <service.icon className="h-6 w-6" />
                </div>
                <span className={`text-xs font-semibold ${service.textColor}`}>
                  {service.name}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Quick Stats Section - ENHANCED with click handlers */}
        <section className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          <button 
            onClick={() => router.push('/dashboard/user/bookings')}
            className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Bookings</p>
                <p className="text-2xl font-bold text-gray-900">{userData.bookings}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </button>
          
          <button 
            onClick={() => router.push('/dashboard/user/wallet')} // NEW WALLET CARD
            className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Wallet</p>
                <p className="text-2xl font-bold text-gray-900">
                  {userData.walletBalance ? `₦${userData.walletBalance.toLocaleString()}` : '₦0'}
                </p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <Wallet className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </button>
          
          <button 
              onClick={() => router.push('/dashboard/user/shop?view=cart')}
              className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
            >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Cart Items</p>
                <p className="text-2xl font-bold text-gray-900">{userData.cartItems}</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-full">
                <ShoppingCart className="h-5 w-5 text-orange-600" />
              </div>
            </div>
          </button>
          
          <button 
            onClick={handleNotificationClick}
            className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Notifications</p>
                <p className="text-2xl font-bold text-gray-900">{totalUnreadCount || userData.notificationCount}</p>
              </div>
              <div className="bg-red-100 p-3 rounded-full">
                <Bell className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </button>
        </section>
      </div>
     {/* Settings Modal */}
          {isSettingsModalOpen && (
            <SettingsModal
              userData={userData}
              onClose={() => setIsSettingsModalOpen(false)}
              onUpdate={handleUserDataUpdate}
            />
          )}
    </div>
  );
}