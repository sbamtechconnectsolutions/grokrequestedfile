'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  User,
  Settings,
  Bell,
  LogOut,
  Home,
  Users,
  Calendar,
  Package,
  BarChart2,
  MessageSquare,
  CreditCard,
  Shield,
  Camera,
  Clock,
  Star,
  Menu,
  X
} from 'lucide-react';
import ServiceProviderSettingsModal from '../modals/ServiceProviderSettingsModal';
import { useMessaging } from '@/hooks/useMessaging';

export default function ServiceProviderNavbar({ userData, onUserDataUpdate }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isAvatarUploading, setIsAvatarUploading] = useState(false);
  const [isHamburgerOpen, setIsHamburgerOpen] = useState(false);
  const dropdownRef = useRef(null);
  const hamburgerRef = useRef(null);
  const fileInputRef = useRef(null);
  const pathname = usePathname();
  const router = useRouter();
  const { totalUnreadCount, isConnected, connect } = useMessaging();

  // Breadcrumb generation for provider routes
  const generateBreadcrumbs = () => {
    const pathSegments = pathname.split('/').filter(segment => segment);
    const breadcrumbs = [
      { name: 'Dashboard', href: '/dashboard/provider' }
    ];

    let currentPath = '';
    pathSegments.forEach((segment, index) => {
      if (index === 0 || index === 1) return; // Skip 'dashboard' and 'provider'

      currentPath += `/${segment}`;
      const name = segment.charAt(0).toUpperCase() + segment.slice(1).replace('-', ' ');
      breadcrumbs.push({
        name,
        href: `/dashboard/provider${currentPath}`
      });
    });

    return breadcrumbs;
  };

  const breadcrumbs = generateBreadcrumbs();

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (hamburgerRef.current && !hamburgerRef.current.contains(event.target)) {
        setIsHamburgerOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initialize messaging connection
  useEffect(() => {
    if (!isConnected) {
      connect();
    }
  }, [isConnected, connect]);

  // Handle avatar upload using Cloudinary
  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    setIsAvatarUploading(true);

    try {
      // Import cloudinary uploader
      const { cloudinaryUploader } = await import('@/lib/cloudinary');

      // Upload avatar without transformations to avoid width parameter issues
      const response = await cloudinaryUploader.uploadAvatar(file);

      // Update provider profile with Cloudinary URL
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;

      const updateResponse = await fetch(`${apiUrl}/api/provider/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          profileImage: response.secure_url
        }),
      });

      const data = await updateResponse.json();

      if (data.success) {
        const updatedUserData = { ...userData, avatar: response.secure_url };
        if (onUserDataUpdate) {
          onUserDataUpdate(updatedUserData);
        }
        alert('Profile picture updated successfully!');
      } else {
        throw new Error(data.message || 'Failed to update profile picture');
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      alert('Failed to update profile picture. Please try again.');
    } finally {
      setIsAvatarUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle notification click
  const handleNotificationClick = () => {
    router.push('/dashboard/provider/messages');
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('lucacify-token');
    router.push('/auth/login');
  };

  // Service Provider dashboard navigation items (in hamburger menu) - Added Payments here
  const dashboardNavItems = [
    { name: 'Overview', href: '/dashboard/provider', icon: Home },
    { name: 'Bookings', href: '/dashboard/provider/bookings', icon: Calendar },
    { name: 'Services', href: '/dashboard/provider/services', icon: Package },
    { name: 'Analytics', href: '/dashboard/provider/analytics', icon: BarChart2 },
    { name: 'Messages', href: '/dashboard/provider/messages', icon: MessageSquare },
    { name: 'Earnings', href: '/dashboard/provider/earnings', icon: CreditCard },
  ];

  // Profile menu items (moved from dropdown to hamburger)
  const profileMenuItems = [
    {
      name: 'View Profile',
      href: '/dashboard/provider/profile',
      icon: User
    },
    {
      name: 'Availability',
      href: '/dashboard/provider/availability',
      icon: Clock
    }
  ];

  // Helper function to check if nav item is active
  const isNavItemActive = (navItem) => {
    // Exact match for overview/home page
    if (navItem.href === '/dashboard/provider' && pathname === '/dashboard/provider') {
      return true;
    }

    // For other routes, check if pathname starts with the href and is not the exact dashboard home
    if (navItem.href !== '/dashboard/provider' && pathname !== '/dashboard/provider') {
      return pathname.startsWith(navItem.href);
    }

    return false;
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0033FF] shadow-md border-b border-blue-700">
        <nav className="container mx-auto px-4 sm:px-6">
          {/* Main row with hamburger, centered logo, and user profile - REDUCED HEIGHT */}
          <div className="flex items-center justify-between py-2 sm:py-3">

            {/* Left: Empty space for balance */}
            <div className="flex items-center">
              {/* This space is intentionally left empty for layout balance */}
            </div>

            {/* Left: Logo - REDUCED SIZE */}
            <div className="flex items-center">
              <Link href="/dashboard/provider" onClick={(e) => { e.preventDefault(); window.location.reload(); }}>
                <Image
                  src="/white-logo.png"
                  alt="Lucacify Logo"
                  width={280}
                  height={120}
                  className="h-12 sm:h-14 md:h-16 lg:h-18 w-auto object-contain hover:scale-105 transition-transform duration-200"
                />
              </Link>
            </div>

            {/* Center: Service Provider Tagline - Hidden on mobile, visible on tablet+ */}
            <div className="hidden md:flex flex-1 flex-col items-center text-center px-4">
              <h1 className="text-lg lg:text-2xl font-bold text-white">SERVICE EXCELLENCE!</h1>
              <p className="text-blue-200 text-xs lg:text-sm mt-1">Professional Pet Service Provider</p>
            </div>

            {/* Right: Notifications & User Profile Section */}
            <div className="flex items-center space-x-4">
              {/* Notifications with click handler */}
              <button
                onClick={handleNotificationClick}
                className="relative p-2 text-white hover:text-blue-200 hover:bg-blue-600 rounded-full transition-all duration-200"              >
                <Bell className="h-6 w-6" />
                {totalUnreadCount > 0 && (
                  <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-red-500 text-white text-xs flex items-center justify-center border-2 border-white">
                    {totalUnreadCount > 9 ? '9+' : totalUnreadCount}
                  </span>
                )}
              </button>

              {/* Simplified User Profile Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center space-x-2 sm:space-x-3 p-2 rounded-lg hover:bg-blue-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2"
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={userData.avatar || `https://placehold.co/40x40/A8D5BA/333333?text=${userData.name.charAt(0).toUpperCase()}`}
                      alt={userData.name}
                      className="h-10 w-10 rounded-full object-cover border-2 border-gray-200 flex-shrink-0"
                      style={{
                        borderRadius: '50%',
                        minWidth: '40px',
                        minHeight: '40px',
                        maxWidth: '40px',
                        maxHeight: '40px'
                      }}
                      onError={(e) => {
                        e.currentTarget.src = `https://placehold.co/40x40/A8D5BA/333333?text=${userData.name.charAt(0).toUpperCase()}`;
                      }}
                    />
                    {isAvatarUploading && (
                      <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      </div>
                    )}
                  </div>
                  <div className="hidden sm:block text-left min-w-0">
                    <div className="text-sm font-semibold text-gray-900 truncate">{userData.name}</div>
                    <div className="text-sm text-white capitalize truncate">Service Provider</div>
                  </div>
                  <ChevronDown className={`h-4 w-4 text-gray-500 transition-transform duration-200 flex-shrink-0 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Simplified Dropdown Menu - Just user info and avatar change */}
                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                    {/* User Info Header */}
                    <div className="px-4 py-3">
                      <div className="flex items-center space-x-3">
                        <div className="relative group">
                          <img
                            src={userData.avatar || `https://placehold.co/48x48/A8D5BA/333333?text=${userData.name.charAt(0).toUpperCase()}`}
                            alt={userData.name}
                            className="h-12 w-12 rounded-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = `https://placehold.co/48x48/A8D5BA/333333?text=${userData.name.charAt(0).toUpperCase()}`;
                            }}
                          />
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 rounded-full flex items-center justify-center transition-all duration-200 opacity-0 group-hover:opacity-100"
                            disabled={isAvatarUploading}
                          >
                            <Camera className="h-4 w-4 text-white" />
                          </button>
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">{userData.name}</div>
                          <div className="text-sm text-gray-500">{userData.email}</div>
                          <div className="text-xs text-gray-400">{userData.location}</div>
                        </div>
                      </div>

                      {/* Provider Status */}
                      <div className="flex items-center space-x-2 mt-2 pt-2 border-t border-gray-100">
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 text-yellow-400" />
                          <span className="text-xs text-gray-500">
                            {userData.rating || '0.0'} ({userData.totalReviews || 0} reviews)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Info Note */}
                    <div className="px-4 py-2 bg-blue-50 border-t border-gray-100">
                      <p className="text-xs text-blue-700">
                        Use the menu (≡) to access navigation and profile settings.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Breadcrumbs Row - REDUCED HEIGHT */}
          <div className="border-t border-gray-100 py-1.5">
            <nav className="flex items-center space-x-2 text-sm text-gray-500">
              {breadcrumbs.map((breadcrumb, index) => (
                <div key={breadcrumb.href} className="flex items-center">
                  {index > 0 && <span className="mx-2">/</span>}
                  <Link
                    href={breadcrumb.href}
                    className={`hover:text-blue-600 transition-colors duration-150 ${index === breadcrumbs.length - 1 ? 'text-gray-900 font-medium' : ''
                      }`}
                  >
                    {breadcrumb.name}
                  </Link>
                </div>
              ))}
            </nav>
          </div>
        </nav>
      </header>

      {/* Hidden file input for avatar upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarUpload}
        className="hidden"
      />

      {/* Settings Modal */}
      {isSettingsModalOpen && (
        <ServiceProviderSettingsModal
          userData={userData}
          onClose={() => setIsSettingsModalOpen(false)}
          onUpdate={onUserDataUpdate}
        />
      )}
    </>
  );
}