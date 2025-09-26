'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import {
  Search, Bell, ChevronDown, PlusCircle, Package, Users, BarChart2,
  Home, CreditCard, Calendar, Settings, Star, TrendingUp, DollarSign,
  Clock, CheckCircle, AlertCircle, Eye, MessageSquare, Camera, MapPin,
  Loader, RefreshCw, Filter, Download, Edit, MoreVertical, UserCheck,
  Target, Zap, Award, TrendingDown, Shield, X, Menu, User, LogOut
} from 'lucide-react';
import ServiceProviderNavbar from '@/components/common/ServiceProviderNavbar';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import { useMessaging } from '@/hooks/useMessaging';

export default function ServiceProviderDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const { totalUnreadCount, isConnected, connect } = useMessaging();
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  // Status verification modal state
  const [isStatusVerificationOpen, setIsStatusVerificationOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Initialize dashboardData with proper default values
const [dashboardData, setDashboardData] = useState({
    provider: {
      id: '',
      displayName: '',
      profileImage: null,
      isVerified: false,
      status: 'pending',
      rating: 0,
      totalReviews: 0,
      verificationCode: '',
      completionRate: 0,
      responseTime: 0,
      joinedDate: ''
    },
    user: {
      name: '',
      email: '',
      avatar: null,
      role: 'service_provider'
    },
    stats: {
      totalBookings: 0,
      pendingBookings: 0,
      ongoingBookings: 0,
      completedBookings: 0,
      todayBookings: 0,
      totalEarnings: 0,
      monthlyEarnings: 0,
      weeklyEarnings: 0,
      pendingPayments: 0,
      availableBalance: 0,
      monthlyGrowth: 0
    },
    recentBookings: [],
    quickStats: {
      responseRate: 0,
      completionRate: 0,
      avgRating: 0,
      totalClients: 0
    },
    upcomingBookings: [],
    recentPayments: []
  });

  // Profile completion check function
  const checkProfileCompletion = () => {
    const hasBasicInfo = dashboardData.provider.displayName && dashboardData.provider.about;
    const hasServices = dashboardData.provider.services && dashboardData.provider.services.length > 0;
    const hasLocation = dashboardData.provider.location && dashboardData.provider.location.city && dashboardData.provider.location.state;
    const hasPricing = dashboardData.provider.pricing && (dashboardData.provider.pricing.hourlyRate || dashboardData.provider.pricing.dayRate);
    const hasImage = dashboardData.provider.profileImage || dashboardData.user.avatar;
    
    return {
      isComplete: hasBasicInfo && hasServices && hasLocation && hasPricing && hasImage,
      missing: {
        basicInfo: !hasBasicInfo,
        services: !hasServices,
        location: !hasLocation,
        pricing: !hasPricing,
        image: !hasImage
      },
      completionPercentage: Math.round(([hasBasicInfo, hasServices, hasLocation, hasPricing, hasImage].filter(Boolean).length / 5) * 100)
    };
  };

  const profileStatus = checkProfileCompletion();

  const dashboardNavItems = [
    { name: 'Overview', href: '/dashboard/provider', icon: Home },
    { name: 'Bookings', href: '/dashboard/provider/bookings', icon: Calendar },
    { name: 'Services', href: '/dashboard/provider/services', icon: Package },
    { name: 'Analytics', href: '/dashboard/provider/analytics', icon: BarChart2 },
    { name: 'Messages', href: '/dashboard/provider/messages', icon: MessageSquare },
    { name: 'Earnings', href: '/dashboard/provider/earnings', icon: CreditCard },
  ];

  // Profile menu items (for hamburger menu)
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

  // Keep only ONE fetchDashboardData function - replace your existing one with this:
  const fetchDashboardData = async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const apiUrl = `${process.env.NEXT_PUBLIC_API_URL}/api/provider/dashboard`;
      const response = await fetch(apiUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('lucacify-token');
        router.push('/auth/login');
        return;
      }

      if (response.status === 404) {
        router.push('/onboarding/provider');
        return;
      }

      const data = await response.json();

      if (data.success) {
        console.log('Raw API Response:', data.data); // Debug log

        setDashboardData(prevData => ({
          ...prevData,
          ...data.data,
          stats: {
            ...prevData.stats,
            ...data.data.stats
          },
          quickStats: {
            ...prevData.quickStats,
            ...data.data.quickStats
          },
          provider: {
            ...prevData.provider,
            ...data.data.provider,
            // Force proper type conversion
            isVerified: Boolean(data.data.provider.isVerified),
            status: String(data.data.provider.status || 'under_review').toLowerCase(),
            verificationCode: data.data.provider.verificationCode || ''
          },
          user: {
            ...prevData.user,
            ...data.data.user
          }
        }));
        setError('');
      } else {
        throw new Error(data.message || 'Failed to fetch dashboard data');
      }

    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Socket connection for real-time updates
  useEffect(() => {
    const initializeSocket = async () => {
      try {
        const token = localStorage.getItem('lucacify-token');
        if (!token) return;

        const socketClient = (await import('@/lib/socketClient')).default;
        await socketClient.connect(token);

        // Listen for status updates with real-time UI updates
        socketClient.on('provider_status_update', (data) => {
          console.log('Received status update:', data);
          if (data.providerId === dashboardData.provider.id) {
            setDashboardData(prev => ({
              ...prev,
              provider: {
                ...prev.provider,
                status: data.status,
                isVerified: data.isVerified,
                adminFeedback: data.adminFeedback
              }
            }));

            if (data.status === 'active') {
              toast.success('🎉 Your account is now active! You can start receiving bookings.', {
                duration: 6000,
                position: 'top-center'
              });
            } else if (data.status === 'approved') {
              toast.success('✅ Your account has been approved! Final activation is in progress.', {
                duration: 5000
              });
            } else if (data.status === 'verification_in_progress') {
              toast.info('🔍 Your documents are being reviewed. Please wait...', {
                duration: 4000
              });
            } else if (data.status === 'rejected' || data.status === 'suspended') {
              toast.error(`❌ Account ${data.status}. Please check your status details.`, {
                duration: 6000
              });
            }
          }
        });

        // Listen for admin messages
        socketClient.on('admin_message', (data) => {
          toast.info('📧 New message from admin. Refreshing dashboard...', {
            duration: 3000
          });
          setTimeout(() => {
            fetchDashboardData();
          }, 1000);
        });

        // Listen for verification updates
        socketClient.on('verification_update', (data) => {
          if (data.providerId === dashboardData.provider.id) {
            toast.info(`📋 Verification update: ${data.message}`, {
              duration: 5000
            });
            fetchDashboardData();
          }
        });

        return () => {
          socketClient.off('provider_status_update');
          socketClient.off('admin_message');
          socketClient.off('verification_update');
        };
      } catch (error) {
        console.error('Socket connection error:', error);
      }
    };

    if (dashboardData.provider.id && dashboardData.provider.id !== '') {
      initializeSocket();
    }
  }, [dashboardData.provider.id]);

  // Real-time status change detection with UI animations
  const [prevStatus, setPrevStatus] = useState(dashboardData.provider.status);

  useEffect(() => {
    if (prevStatus && prevStatus !== dashboardData.provider.status) {
      const statusElement = document.querySelector('[data-status-indicator]');
      if (statusElement) {
        statusElement.classList.add('animate-pulse');
        setTimeout(() => {
          statusElement.classList.remove('animate-pulse');
        }, 2000);
      }

      setPrevStatus(dashboardData.provider.status);
    }
  }, [dashboardData.provider.status, prevStatus]);

  // FIXED Status Verification Modal Component
  const StatusVerificationModal = () => {
    const [inputCode, setInputCode] = useState('');
    const [error, setError] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [statusDetails, setStatusDetails] = useState(null);

    // Auto-populate with current provider data if modal is opened
    useEffect(() => {
      if (dashboardData.provider.verificationCode && !inputCode) {
        setInputCode(dashboardData.provider.verificationCode);
      }
    }, [dashboardData.provider.verificationCode, inputCode]);

    const handleVerifyStatus = async () => {
      if (!inputCode.trim()) {
        setError('Please enter your verification code');
        return;
      }

      setIsVerifying(true);
      setError('');

      try {
        const token = localStorage.getItem('lucacify-token');
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/provider/verify-status`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ verificationCode: inputCode.toUpperCase() })
        });

        const data = await response.json();

        if (data.success) {
          // Use real API data with proper fallbacks
          setStatusDetails({
            status: data.status || dashboardData.provider.status,
            isVerified: data.isVerified !== undefined ? data.isVerified : dashboardData.provider.isVerified,
            message: data.message || getStatusMessage(dashboardData.provider.status),
            lastUpdated: data.lastUpdated || new Date().toISOString(),
            data: {
              verificationCode: data.data?.verificationCode || dashboardData.provider.verificationCode,
              ...data.data
            }
          });
          setError('');
        } else {
          setError(data.message || 'Failed to verify status');
          // Show current dashboard status even on API error
          setStatusDetails({
            status: dashboardData.provider.status,
            isVerified: dashboardData.provider.isVerified,
            message: getStatusMessage(dashboardData.provider.status),
            lastUpdated: new Date().toISOString(),
            data: {
              verificationCode: dashboardData.provider.verificationCode
            }
          });
        }
      } catch (err) {
        console.error('Status verification error:', err);
        // Fallback to current dashboard data on network error
        setStatusDetails({
          status: dashboardData.provider.status,
          isVerified: dashboardData.provider.isVerified,
          message: getStatusMessage(dashboardData.provider.status),
          lastUpdated: new Date().toISOString(),
          data: {
            verificationCode: dashboardData.provider.verificationCode
          }
        });
        setError('Network error - showing current status');
      } finally {
        setIsVerifying(false);
      }
    };

    const handleClose = () => {
      setIsStatusVerificationOpen(false);
      if (statusDetails && statusDetails.status !== dashboardData.provider.status) {
        fetchDashboardData();
      }
    };

    const getStatusColor = (status) => {
      const colors = {
        'active': 'text-green-600',
        'approved': 'text-blue-600',
        'under_review': 'text-yellow-600',
        'pending_verification': 'text-orange-600',
        'verification_in_progress': 'text-blue-600',
        'suspended': 'text-red-600',
        'rejected': 'text-red-600'
      };
      return colors[status] || 'text-gray-600';
    };

    const getStatusIcon = (status) => {
      if (status === 'active') return <CheckCircle className="h-8 w-8 text-green-600" />;
      if (status === 'rejected' || status === 'suspended') return <AlertCircle className="h-8 w-8 text-red-600" />;
      return <Clock className="h-8 w-8 text-yellow-600" />;
    };

    const getStatusBgColor = (status) => {
      if (status === 'active') return 'bg-green-50 border-green-200';
      if (status === 'rejected' || status === 'suspended') return 'bg-red-50 border-red-200';
      return 'bg-blue-50 border-blue-200';
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b border-gray-200 p-4 sm:p-6 rounded-t-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                {statusDetails ? 'Status Details' : 'Account Status Check'}
              </h3>
              <button
                onClick={handleClose}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full"
                disabled={isVerifying}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {!statusDetails ? (
              <>
                <div className="text-center mb-6">
                  <Shield className="h-12 w-12 text-blue-600 mx-auto mb-3" />
                  <p className="text-sm text-gray-600">
                    {dashboardData.provider.verificationCode
                      ? 'Your verification code is auto-filled. Click "Check Status" to get the latest updates.'
                      : 'Enter your verification code to check your account status'
                    }
                  </p>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    className="w-full px-4 py-3 text-center font-mono border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                    placeholder="LP-XXXXXXXXX-XXX"
                    disabled={isVerifying}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {dashboardData.provider.verificationCode
                      ? 'Your current verification code is loaded'
                      : 'Check your email or dashboard for your verification code'
                    }
                  </p>
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
                    <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
                  <button
                    onClick={handleClose}
                    className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                    disabled={isVerifying}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleVerifyStatus}
                    disabled={isVerifying || !inputCode.trim()}
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 text-sm"
                  >
                    {isVerifying ? (
                      <Loader className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    <span>{isVerifying ? 'Checking...' : 'Check Status'}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-center mb-6">
                  {getStatusIcon(statusDetails.status)}
                  <h4 className={`text-xl font-bold mt-3 ${getStatusColor(statusDetails.status)}`}>
                    {statusDetails.status.split('_').map(word =>
                      word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(' ')}
                  </h4>
                  {statusDetails.isVerified && (
                    <span className="inline-block mt-2 bg-green-100 text-green-800 text-sm px-3 py-1 rounded-full animate-pulse">
                      ✓ Verified Account
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  <div className={`border rounded-lg p-4 ${getStatusBgColor(statusDetails.status)}`}>
                    <div className="flex items-start space-x-2">
                      <MessageSquare className={`h-5 w-5 flex-shrink-0 mt-0.5 ${statusDetails.status === 'active' ? 'text-green-600' :
                        statusDetails.status === 'rejected' || statusDetails.status === 'suspended' ? 'text-red-600' :
                          'text-blue-600'
                        }`} />
                      <div>
                        <h5 className={`font-medium mb-1 ${statusDetails.status === 'active' ? 'text-green-900' :
                          statusDetails.status === 'rejected' || statusDetails.status === 'suspended' ? 'text-red-900' :
                            'text-blue-900'
                          }`}>Status Message</h5>
                        <p className={`text-sm leading-relaxed ${statusDetails.status === 'active' ? 'text-green-800' :
                          statusDetails.status === 'rejected' || statusDetails.status === 'suspended' ? 'text-red-800' :
                            'text-blue-800'
                          }`}>
                          {statusDetails.message}
                        </p>
                      </div>
                    </div>
                  </div>

                  {statusDetails.lastUpdated && (
                    <div className="text-center text-xs text-gray-500">
                      Last updated: {new Date(statusDetails.lastUpdated).toLocaleString()}
                    </div>
                  )}

                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Verification Code:</span>
                      <span className="font-mono text-sm text-gray-900 break-all">
                        {statusDetails.data.verificationCode}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Account Verified:</span>
                      <span className={`text-sm font-medium ${statusDetails.isVerified ? 'text-green-600' : 'text-orange-600'}`}>
                        {statusDetails.isVerified ? 'Yes' : 'Pending'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Current Status:</span>
                      <span className={`text-sm font-medium px-2 py-1 rounded-full ${statusDetails.status === 'active' ? 'bg-green-100 text-green-800' :
                        statusDetails.status === 'rejected' || statusDetails.status === 'suspended' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                        {statusDetails.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-3 pt-2">
                    <button
                      onClick={handleClose}
                      className={`w-full text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium ${statusDetails.status === 'active' ? 'bg-green-600 hover:bg-green-700' :
                        statusDetails.status === 'rejected' || statusDetails.status === 'suspended' ? 'bg-red-600 hover:bg-red-700' :
                          'bg-blue-600 hover:bg-blue-700'
                        }`}
                    >
                      {statusDetails.status === 'active' ? 'Continue to Dashboard' : 'Close'}
                    </button>

                    {statusDetails.status === 'pending_verification' && (
                      <button
                        onClick={() => {
                          handleClose();
                          router.push('/dashboard/provider/verification');
                        }}
                        className="w-full bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors text-sm font-medium"
                      >
                        Upload Documents
                      </button>
                    )}

                    {(statusDetails.status === 'suspended' || statusDetails.status === 'rejected') && (
                      <button
                        onClick={() => {
                          handleClose();
                          window.location.href = 'mailto:support@lucacify.com?subject=Account Status Inquiry&body=My verification code: ' + statusDetails.data.verificationCode;
                        }}
                        className="w-full bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium"
                      >
                        Contact Support
                      </button>
                    )}

                    {statusDetails.status === 'active' && (
                      <button
                        onClick={() => {
                          handleClose();
                          router.push('/dashboard/provider/services');
                        }}
                        className="w-full bg-green-100 text-green-700 px-4 py-2 rounded-lg hover:bg-green-200 transition-colors text-sm font-medium"
                      >
                        Manage Services
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Fetch dashboard data - Initial load
  useEffect(() => {
    fetchDashboardData();
  }, []);

  // FIXED: Debug logging useEffect - Add this as a separate useEffect
  // Enhanced Debug logging useEffect
  useEffect(() => {
    if (dashboardData.provider.status && dashboardData.provider.status !== '') {
      console.log('=== DASHBOARD STATUS DEBUG ===');
      console.log('Raw API Data:', dashboardData);
      console.log('Provider Status raw:', JSON.stringify(dashboardData.provider.status));
      console.log('Provider isVerified raw:', JSON.stringify(dashboardData.provider.isVerified));
      console.log('Status type:', typeof dashboardData.provider.status);
      console.log('isVerified type:', typeof dashboardData.provider.isVerified);
      console.log('Status === "active":', dashboardData.provider.status === 'active');
      console.log('isVerified === true:', dashboardData.provider.isVerified === true);
      console.log('Should show verified badge:', dashboardData.provider.status === 'active');
      console.log('Full provider object:', dashboardData.provider);
      console.log('==============================');
    }
  }, [dashboardData.provider.status, dashboardData.provider.isVerified]);
  // Auto-refresh dashboard every 30 seconds when status is pending
  useEffect(() => {
    if (!dashboardData.provider.isVerified &&
      ['under_review', 'pending_verification', 'verification_in_progress'].includes(dashboardData.provider.status)) {
      const refreshInterval = setInterval(() => {
        fetchDashboardData();
      }, 30000);

      return () => clearInterval(refreshInterval);
    }
  }, [dashboardData.provider.status, dashboardData.provider.isVerified]);

  // Initialize messaging connection with error handling
  useEffect(() => {
    if (!isConnected) {
      try {
        connect();
      } catch (error) {
        console.warn('Failed to initialize messaging connection:', error);
      }
    }
  }, [isConnected, connect]);

  // Handle navigation to packages/pricing setup
  const handleBeginSetup = () => {
    router.push('/dashboard/provider/services');
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN'
    }).format(amount || 0);
  };

  // Get status badge styling
  const getStatusBadge = (status) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      under_review: 'bg-blue-100 text-blue-800',
      suspended: 'bg-red-100 text-red-800'
    };
    return styles[status] || styles.pending;
  };

  // Handle user data updates
  const handleUserDataUpdate = (updatedUserData) => {
    setDashboardData(prev => ({
      ...prev,
      user: { ...prev.user, ...updatedUserData }
    }));
  };

  // Handle search
  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('lucacify-token');
    router.push('/auth/login');
  };

  // Filter bookings based on search
  const filteredBookings = dashboardData.recentBookings.filter(booking =>
    booking.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    booking.service?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    booking.petName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Quick action handlers
  const quickActions = [
    {
      title: 'View All Bookings',
      description: 'Manage your bookings',
      icon: Calendar,
      action: () => router.push('/dashboard/provider/bookings'),
      color: 'bg-blue-500',
      count: dashboardData.stats.pendingBookings
    },
    {
      title: 'Update Services',
      description: 'Manage your services',
      icon: Package,
      action: () => router.push('/dashboard/provider/services'),
      color: 'bg-green-500'
    },
    {
      title: 'Check Messages',
      description: 'Customer messages',
      icon: MessageSquare,
      action: () => router.push('/dashboard/provider/messages'),
      color: 'bg-purple-500',
      count: totalUnreadCount
    },
    {
      title: 'View Analytics',
      description: 'Performance insights',
      icon: BarChart2,
      action: () => router.push('/dashboard/provider/analytics'),
      color: 'bg-orange-500'
    }
  ];

  // Helper function to get status progress percentage
  const getStatusProgress = (status) => {
    const progressMap = {
      'under_review': 20,
      'pending_verification': 40,
      'verification_in_progress': 60,
      'approved': 80,
      'active': 100,
      'suspended': 60,
      'rejected': 20
    };
    return progressMap[status] || 0;
  };

  // Helper function to get step completion status
  const getStepStatus = (stepIndex, currentStatus) => {
    const statusOrder = ['under_review', 'pending_verification', 'verification_in_progress', 'approved', 'active'];
    const currentIndex = statusOrder.indexOf(currentStatus);

    if (currentIndex >= stepIndex) return 'completed';
    if (currentIndex + 1 === stepIndex) return 'current';
    return 'pending';
  };

  // Helper function to get progress color based on completion
  const getProgressColor = (progress) => {
    if (progress === 100) return 'bg-green-500';
    if (progress >= 80) return 'bg-blue-500';
    if (progress >= 40) return 'bg-yellow-500';
    return 'bg-gray-300';
  };

  // Helper function to get status title
  const getStatusTitle = (status) => {
    const titleMap = {
      'under_review': 'Application Under Review',
      'pending_verification': 'Pending Verification',
      'verification_in_progress': 'Verification In Progress',
      'approved': 'Account Approved',
      'active': 'Account Active',
      'suspended': 'Account Suspended',
      'rejected': 'Application Rejected'
    };
    return titleMap[status] || 'Status Unknown';
  };

  // Helper function to get status message
  const getStatusMessage = (status) => {
    const messageMap = {
      'under_review': 'Our team is reviewing your application. You will receive an email once we proceed to the next step.',
      'pending_verification': 'Please upload your verification documents to proceed with account approval.',
      'verification_in_progress': 'Your documents are being reviewed by our verification team. This may take 2-5 business days.',
      'approved': 'Congratulations! Your account has been approved. Complete the final setup to start receiving bookings.',
      'active': 'Your account is verified and active. You can now receive bookings from pet owners.',
      'suspended': 'Your account is currently suspended. Please contact support for assistance.',
      'rejected': 'Your account application was not approved. Please contact support for more information or to reapply.'
    };
    return messageMap[status] || 'Please contact support for status information.';
  };

  // Loading state
  if (loading) {
    return <LoadingOverlay isLoading={true} message="Loading your dashboard..." />;
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <ServiceProviderNavbar
          userData={{
            ...dashboardData.user,
            role: 'service_provider',
            notificationCount: 0
          }}
          onUserDataUpdate={handleUserDataUpdate}
        />
        <div className="flex items-center justify-center h-96 px-4">
          <div className="text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4 text-sm sm:text-base">{error}</p>
            <button
              onClick={() => fetchDashboardData()}
              className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 text-sm"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Service Provider Navbar */}
      <ServiceProviderNavbar
        userData={{
          ...dashboardData.user,
          avatar: dashboardData.user.avatar || dashboardData.provider.profileImage,
          role: 'service_provider',
          location: 'Service Provider',
          notificationCount: totalUnreadCount || dashboardData.stats.pendingBookings,
          rating: dashboardData.provider.rating,
          totalReviews: dashboardData.provider.totalReviews
        }}
        onUserDataUpdate={handleUserDataUpdate}
      />

      {/* Menu Drawer Overlay */}
      <div
        onClick={() => setIsMenuOpen(false)}
        className={`fixed top-0 left-0 h-full w-full bg-black bg-opacity-40 z-30 transition-opacity duration-300 ${isMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
      ></div>

      {/* Slide-out Menu - Full overlay */}
      <aside
        className={`fixed top-0 left-0 h-full w-3/4 max-w-xs sm:max-w-sm bg-white z-[60] transform transition-transform duration-300 ease-in-out ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full">
          {/* Header / Close Button */}
          <div className="p-4 sm:p-6 border-b border-gray-100">
            <button onClick={() => setIsMenuOpen(false)} className="p-2">
              <X className="h-6 w-6 sm:h-7 sm:w-7 text-gray-700" />
            </button>
          </div>

          {/* Main Menu Content */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
            {/* Removed mt-16 so it overlaps navbar */}
            <nav className="flex flex-col space-y-6">
              <div>
                <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Navigation</h3>
                <div className="space-y-2">
                  {dashboardNavItems.map((item) => (
                    <button
                      key={item.name}
                      onClick={() => {
                        setIsMenuOpen(false);
                        router.push(item.href);
                      }}
                      className="flex items-center text-base sm:text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                    >
                      <item.icon className="h-5 w-5 sm:h-6 sm:w-6 mr-3 sm:mr-4" strokeWidth={1.5} />
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h3 className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Profile</h3>
                <div className="space-y-2">
                  {profileMenuItems.map((item) => (
                    <button
                      key={item.name}
                      onClick={() => {
                        setIsMenuOpen(false);
                        router.push(item.href);
                      }}
                      className="flex items-center text-base sm:text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                    >
                      <item.icon className="h-5 w-5 sm:h-6 sm:w-6 mr-3 sm:mr-4" strokeWidth={1.5} />
                      <span>{item.name}</span>
                    </button>
                  ))}

                  <button
                    onClick={() => {
                      setIsSettingsModalOpen(true);
                      setIsMenuOpen(false);
                    }}
                    className="flex items-center text-base sm:text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                  >
                    <Settings className="h-5 w-5 sm:h-6 sm:w-6 mr-3 sm:mr-4" strokeWidth={1.5} />
                    <span>Settings</span>
                  </button>

                  {dashboardData.user.role === 'admin' && (
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        router.push('/admin');
                      }}
                      className="flex items-center text-base sm:text-lg text-gray-700 hover:text-blue-600 hover:bg-gray-50 w-full text-left px-3 py-3 rounded-lg transition-colors duration-150"
                    >
                      <Shield className="h-5 w-5 sm:h-6 sm:w-6 mr-3 sm:mr-4" strokeWidth={1.5} />
                      <span>Admin Panel</span>
                    </button>
                  )}
                </div>
              </div>
            </nav>
          </div>

          {/* Footer / Logout */}
          <div className="p-4 sm:p-6 border-t border-gray-100">
            <button
              onClick={handleLogout}
              className="flex items-center text-base sm:text-lg text-white bg-red-500 hover:bg-red-600 w-full px-3 py-3 rounded-lg transition-colors duration-150"
            >
              <LogOut className="h-5 w-5 sm:h-6 sm:w-6 mr-3 sm:mr-4" strokeWidth={1.5} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>
      {/* Floating Hamburger Button - Below breadcrumbs, fully responsive */}
      <button
        onClick={() => setIsMenuOpen(true)}
        className={`fixed top-36 sm:top-40 md:top-44 lg:top-48 left-3 sm:left-4 z-50 bg-blue-600 hover:bg-blue-700 text-white p-2.5 sm:p-3 rounded-full shadow-lg backdrop-blur-sm transition-all duration-300 transform hover:scale-110 hover:shadow-xl ${isMenuOpen ? 'translate-x-80 opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'
          } group`}
      >
        <Menu className="h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-200 group-hover:rotate-90" />
      </button>
      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Welcome Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col space-y-4 lg:space-y-0 lg:flex-row lg:items-center lg:justify-between">
            <div className="mb-4 lg:mb-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                Hi {dashboardData.provider.displayName || dashboardData.user.name},
              </h1>
              <p className="text-gray-600 mt-1 text-sm sm:text-base">Welcome to your service provider dashboard</p>
              {dashboardData.provider.joinedDate && (
                <p className="text-sm text-gray-500 mt-1">
                  Member since {new Date(dashboardData.provider.joinedDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long'
                  })}
                </p>
              )}
            </div>

            <div className="flex flex-col space-y-3 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-4">
              {/* Status Badge */}
              <span
                data-status-indicator
                className={`px-3 py-1 rounded-full text-sm font-medium inline-block transition-all duration-300 ${getStatusBadge(dashboardData.provider.status)}`}
              >
                {dashboardData.provider.status === 'under_review' ? 'Under Review' :
                  dashboardData.provider.status === 'pending_verification' ? 'Pending Verification' :
                    dashboardData.provider.status === 'verification_in_progress' ? 'Verification in Progress' :
                      dashboardData.provider.status === 'approved' ? 'Approved' :
                        dashboardData.provider.status === 'active' ? 'Active' :
                          dashboardData.provider.status === 'suspended' ? 'Suspended' :
                            dashboardData.provider.status === 'rejected' ? 'Rejected' :
                              dashboardData.provider.status.charAt(0).toUpperCase() + dashboardData.provider.status.slice(1)}
                {dashboardData.provider.isVerified && (
                  <span className="ml-1">✓</span>
                )}
              </span>

              {/* Action Buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={() => router.push('/dashboard/provider/profile')}
                  className="flex items-center px-3 sm:px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  <Edit className="h-4 w-4 mr-1 sm:mr-2" />
                  <span className="hidden sm:inline">Edit Profile</span>
                  <span className="sm:hidden">Edit</span>
                </button>

                <button
                  onClick={() => fetchDashboardData(true)}
                  disabled={refreshing}
                  className="p-2 text-gray-500 hover:text-blue-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* FIXED Account Status Section - Replace entire existing section with this */}
          {(dashboardData.provider.status === 'active') ? (
            <div className="mt-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-green-500 rounded-full p-3">
                    <CheckCircle className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-green-900">✓ Verified Provider</h3>
                    <p className="text-sm text-green-700">Your account is verified and active</p>
                    <p className="text-xs text-green-600 mt-1">
                      Verification Code: <span className="font-mono font-bold">{dashboardData.provider.verificationCode}</span>
                    </p>
                  </div>
                </div>
                <div className="hidden sm:block">
                  <Award className="h-16 w-16 text-green-400 opacity-50" />
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 bg-white border border-gray-200 rounded-lg p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Status</h3>

              <div className="mb-6">
                <div className="flex items-center justify-between relative">
                  <div className="absolute top-4 left-0 right-0 h-1 bg-gray-200 rounded-full"></div>
                  <div
                    className={`absolute top-4 left-0 h-1 rounded-full transition-all duration-500 ease-in-out ${getProgressColor(getStatusProgress(dashboardData.provider.status))}`}
                    style={{ width: `${getStatusProgress(dashboardData.provider.status)}%` }}
                  ></div>

                  <div className="relative flex justify-between w-full">
                    {[
                      { status: 'under_review', label: 'Application', short: 'App' },
                      { status: 'pending_verification', label: 'Verification', short: 'Docs' },
                      { status: 'verification_in_progress', label: 'Review', short: 'Review' },
                      { status: 'approved', label: 'Approved', short: 'Ready' },
                      { status: 'active', label: 'Active', short: 'Live' }
                    ].map((step, index) => {
                      const stepStatus = getStepStatus(index, dashboardData.provider.status);
                      return (
                        <div key={step.status} className="flex flex-col items-center">
                          <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${stepStatus === 'completed' ? 'border-green-500 bg-green-500' :
                            stepStatus === 'current' ? 'border-blue-500 bg-blue-500' :
                              'border-gray-300 bg-white'
                            }`}>
                            {stepStatus === 'completed' ? (
                              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                            ) : stepStatus === 'current' ? (
                              <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-white animate-pulse" />
                            ) : (
                              <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-gray-300"></div>
                            )}
                          </div>
                          <div className="mt-1 sm:mt-2 text-center">
                            <p className={`text-xs font-medium transition-colors duration-300 ${stepStatus === 'completed' ? 'text-green-700' :
                              stepStatus === 'current' ? 'text-blue-700' : 'text-gray-500'
                              } hidden sm:block`}>{step.label}</p>
                            <p className={`text-xs font-medium transition-colors duration-300 ${stepStatus === 'completed' ? 'text-green-700' :
                              stepStatus === 'current' ? 'text-blue-700' : 'text-gray-500'
                              } sm:hidden`}>{step.short}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-start mb-4">
                {dashboardData.provider.status === 'rejected' || dashboardData.provider.status === 'suspended' ? (
                  <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
                ) : (
                  <Clock className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0 animate-pulse" />
                )}

                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center mb-2">
                    <h4 className={`font-medium text-sm sm:text-base ${dashboardData.provider.status === 'rejected' || dashboardData.provider.status === 'suspended' ? 'text-red-800' : 'text-yellow-800'
                      }`}>
                      {getStatusTitle(dashboardData.provider.status)}
                    </h4>

                    {dashboardData.provider.isVerified && (
                      <span className="mt-2 sm:mt-0 sm:ml-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full inline-block animate-pulse">
                        ✓ Verified
                      </span>
                    )}
                  </div>

                  <p className={`text-sm ${dashboardData.provider.status === 'rejected' || dashboardData.provider.status === 'suspended' ? 'text-red-700' : 'text-yellow-700'
                    }`}>
                    {getStatusMessage(dashboardData.provider.status)}
                  </p>

                  {dashboardData.provider.verificationCode && (
                    <p className="text-sm text-gray-600 mt-2">
                      Your verification code: <span className="font-mono font-bold text-blue-600 break-all">{dashboardData.provider.verificationCode}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className={`rounded-lg p-4 ${dashboardData.provider.status === 'rejected' || dashboardData.provider.status === 'suspended' ? 'bg-red-50' : 'bg-blue-50'
                }`}>
                <p className={`text-sm mb-3 ${dashboardData.provider.status === 'rejected' || dashboardData.provider.status === 'suspended' ? 'text-red-800' : 'text-blue-800'
                  }`}>
                  Check for detailed updates about your account verification status.
                </p>
                <button
                  onClick={() => setIsStatusVerificationOpen(true)}
                  className={`text-white text-sm px-4 py-2 rounded-lg transition-colors ${dashboardData.provider.status === 'rejected' || dashboardData.provider.status === 'suspended'
                    ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                >
                  Check Status
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Search Bar */}
        <div className="mb-4 sm:mb-6">
          <div className="relative max-w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search bookings, customers..."
              value={searchQuery}
              onChange={handleSearch}
              className="w-full pl-10 pr-4 py-3 bg-white rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent shadow-sm text-sm sm:text-base"
            />
          </div>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{dashboardData.stats.totalBookings}</p>
                <div className="flex items-center mt-2">
                  <span className="text-green-600 text-xs sm:text-sm font-medium flex items-center">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    +{dashboardData.stats.completedBookings} completed
                  </span>
                </div>
              </div>
              <div className="bg-blue-100 p-2 sm:p-3 rounded-full">
                <Calendar className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-1">{dashboardData.stats.pendingBookings}</p>
                <div className="flex items-center mt-2">
                  <span className="text-blue-600 text-xs sm:text-sm font-medium">
                    {dashboardData.stats.todayBookings} today
                  </span>
                </div>
              </div>
              <div className="bg-yellow-100 p-2 sm:p-3 rounded-full">
                <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Monthly Earnings</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900 mt-1">{formatCurrency(dashboardData.stats.monthlyEarnings)}</p>
                <div className="flex items-center mt-2">
                  <TrendingUp className="h-3 w-3 text-green-600 mr-1" />
                  <span className="text-green-600 text-xs sm:text-sm font-medium">
                    {dashboardData.stats.monthlyGrowth ? `+${dashboardData.stats.monthlyGrowth}% vs last month` : 'No data'}
                  </span>
                </div>
              </div>
              <div className="bg-green-100 p-2 sm:p-3 rounded-full">
                <DollarSign className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Rating</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{(dashboardData.quickStats.avgRating || dashboardData.provider.rating || 0).toFixed(1)}</p>
                <div className="flex items-center mt-2">
                  <Star className="h-3 w-3 text-yellow-400 mr-1" />
                  <span className="text-gray-600 text-xs sm:text-sm">
                    {dashboardData.provider.totalReviews} reviews
                  </span>
                </div>
              </div>
              <div className="bg-purple-100 p-2 sm:p-3 rounded-full">
                <Star className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 sm:gap-8">
          {/* Left Column - Primary Content */}
          <div className="xl:col-span-2 space-y-6 sm:space-y-8">
            {/* Setup CTA - Only show if profile is incomplete */}
            {!profileStatus.isComplete && (
              <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-2xl p-6 sm:p-8 shadow-lg">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center mb-3">
                      <h2 className="text-xl sm:text-2xl font-bold">
                        Complete Your Profile Setup
                      </h2>
                      <span className="ml-3 bg-white bg-opacity-20 text-white text-sm px-2 py-1 rounded-full">
                        {profileStatus.completionPercentage}% Complete
                      </span>
                    </div>
                    
                    <p className="text-blue-100 mb-4 leading-relaxed text-sm sm:text-base">
                      Complete the missing fields below to get verified and start receiving bookings from pet owners.
                    </p>
                    
                    {/* Missing items checklist */}
                    <div className="mb-6 space-y-2">
                      {profileStatus.missing.basicInfo && (
                        <div className="flex items-center text-blue-100 text-sm">
                          <div className="w-2 h-2 bg-yellow-300 rounded-full mr-2"></div>
                          Add profile description and display name
                        </div>
                      )}
                      {profileStatus.missing.services && (
                        <div className="flex items-center text-blue-100 text-sm">
                          <div className="w-2 h-2 bg-yellow-300 rounded-full mr-2"></div>
                          Add your services and specializations
                        </div>
                      )}
                      {profileStatus.missing.location && (
                        <div className="flex items-center text-blue-100 text-sm">
                          <div className="w-2 h-2 bg-yellow-300 rounded-full mr-2"></div>
                          Set your service location
                        </div>
                      )}
                      {profileStatus.missing.pricing && (
                        <div className="flex items-center text-blue-100 text-sm">
                          <div className="w-2 h-2 bg-yellow-300 rounded-full mr-2"></div>
                          Configure your pricing
                        </div>
                      )}
                      {profileStatus.missing.image && (
                        <div className="flex items-center text-blue-100 text-sm">
                          <div className="w-2 h-2 bg-yellow-300 rounded-full mr-2"></div>
                          Upload profile picture
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleBeginSetup}
                      className="bg-white text-blue-600 font-bold py-3 px-6 sm:px-8 rounded-lg hover:bg-gray-100 transition-colors inline-flex items-center text-sm sm:text-base"
                    >
                      <PlusCircle className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                      Complete Setup ({5 - Object.values(profileStatus.missing).filter(Boolean).length} items left)
                    </button>
                  </div>
                  <div className="hidden lg:block mt-4 lg:mt-0">
                    <Package size={80} className="opacity-20" />
                  </div>
                </div>
              </div>
            )}
            {/* Recent Bookings */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-4 sm:p-6 border-b border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3 sm:mb-0">Recent Bookings</h3>
                  <div className="flex items-center space-x-3">
                    <button className="text-gray-400 hover:text-gray-600 p-1">
                      <Filter className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => router.push('/dashboard/provider/bookings')}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      View All
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-6">
                {filteredBookings.length > 0 ? (
                  <div className="space-y-4">
                    {filteredBookings.slice(0, 5).map((booking) => (
                      <div key={booking.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex items-center space-x-3 sm:space-x-4 mb-3 sm:mb-0">
                          <img
                            src={booking.customerAvatar || `https://placehold.co/48x48/E5E7EB/6B7280?text=${booking.customerName.charAt(0)}`}
                            alt={booking.customerName}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-gray-900 text-sm sm:text-base truncate">{booking.customerName}</p>
                            <p className="text-sm text-gray-600 truncate">
                              {booking.service} for {booking.petName} ({booking.petType})
                            </p>
                            <p className="text-xs text-gray-500 flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {new Date(booking.scheduledDate).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:text-right sm:flex-col sm:items-end">
                          <div>
                            <p className="font-bold text-gray-900 text-sm sm:text-base">{formatCurrency(booking.amount)}</p>
                            <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${booking.status === 'completed' ? 'bg-green-100 text-green-700' :
                              booking.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                                booking.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-gray-100 text-gray-700'
                              }`}>
                              {booking.status.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>
                          <button className="text-gray-400 hover:text-gray-600 mt-2 sm:mt-1">
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 sm:py-12">
                    <Users size={48} className="mx-auto text-gray-400 mb-4" />
                    <p className="text-gray-600 mb-2 text-sm sm:text-base">
                      {searchQuery ? 'No bookings match your search' : 
                       !profileStatus.isComplete ? 'Complete your profile to receive bookings' : 
                       dashboardData.provider.status !== 'active' ? 'Waiting for account verification' :
                       'No bookings yet'}
                    </p>
                    <p className="text-gray-500 text-sm">
                      {searchQuery ? 'Try a different search term' : 
                       !profileStatus.isComplete ? `Profile is ${profileStatus.completionPercentage}% complete. Add missing information to get started.` :
                       dashboardData.provider.status !== 'active' ? 'Your account is under review. You\'ll receive bookings once approved.' :
                       'Your profile is ready. Customers will start booking your services soon.'}
                    </p>
                    {!searchQuery && !profileStatus.isComplete && (
                      <button
                        onClick={handleBeginSetup}
                        className="mt-4 bg-blue-600 text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                      >
                        Complete Profile ({5 - Object.values(profileStatus.missing).filter(Boolean).length} steps left)
                      </button>
                    )}
                    {!searchQuery && profileStatus.isComplete && dashboardData.provider.status !== 'active' && (
                      <button
                        onClick={() => setIsStatusVerificationOpen(true)}
                        className="mt-4 bg-yellow-600 text-white px-4 sm:px-6 py-2 rounded-lg hover:bg-yellow-700 transition-colors text-sm"
                      >
                        Check Verification Status
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Today's Overview Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
              <div className="p-4 sm:p-6 border-b border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 sm:mb-0">Today's Overview</h3>
                  <span className="text-sm text-gray-500">
                    {new Date().toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-6 space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg">
                    <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{dashboardData.stats.todayBookings}</p>
                    <p className="text-gray-600 text-xs sm:text-sm">Today's Bookings</p>
                  </div>
                  <div className="text-center p-3 sm:p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{dashboardData.stats.ongoingBookings}</p>
                    <p className="text-gray-600 text-xs sm:text-sm">Ongoing Services</p>
                  </div>
                  <div className="text-center p-3 sm:p-4 bg-purple-50 rounded-lg">
                    <MessageSquare className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600 mx-auto mb-2" />
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{totalUnreadCount || 0}</p>
                    <p className="text-gray-600 text-xs sm:text-sm">New Messages</p>
                  </div>
                  <div className="text-center p-3 sm:p-4 bg-yellow-50 rounded-lg">
                    <Star className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-500 mx-auto mb-2" />
                    <p className="text-xl sm:text-2xl font-bold text-gray-900">{(dashboardData.provider.rating || 0).toFixed(1)}</p>
                    <p className="text-gray-600 text-xs sm:text-sm">Current Rating</p>
                  </div>
                </div>

                {/* Upcoming Bookings */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Upcoming Bookings</h4>
                  {dashboardData.upcomingBookings?.length > 0 ? (
                    <div className="space-y-3">
                      {dashboardData.upcomingBookings.slice(0, 3).map((booking) => (
                        <div key={booking.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <img
                              src={booking.customerAvatar || `https://placehold.co/40x40/E5E7EB/6B7280?text=${booking.customerName.charAt(0)}`}
                              alt={booking.customerName}
                              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-gray-900 text-sm truncate">{booking.customerName}</p>
                              <p className="text-xs text-gray-600 truncate">{booking.service}</p>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-sm font-medium text-gray-900">
                              {new Date(booking.scheduledDate).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-gray-500">
                              {new Date(booking.scheduledDate).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 sm:py-8 bg-gray-50 rounded-lg">
                      <Calendar className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-600 text-sm sm:text-base">No upcoming bookings</p>
                      <p className="text-gray-500 text-xs sm:text-sm">Your schedule is clear for today</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Provider Profile Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
              <div className="text-center">
                <div className="relative inline-block mb-4">
                  <img
                    src={dashboardData.provider.profileImage || dashboardData.user.avatar ||
                      `https://placehold.co/80x80/E5E7EB/6B7280?text=${dashboardData.provider.displayName?.charAt(0) || 'P'}`}
                    alt="Profile"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover mx-auto border-4 border-white shadow-md"
                  />
                  {dashboardData.provider.isVerified && (
                    <div className="absolute -bottom-1 -right-1 bg-green-500 text-white rounded-full p-1">
                      <CheckCircle size={16} />
                    </div>
                  )}
                </div>

                <h3 className="font-semibold text-gray-900 mb-1 text-sm sm:text-base truncate">
                  {dashboardData.provider.displayName || dashboardData.user.name}
                </h3>

                <div className="flex items-center justify-center mb-3">
                  <Star className="h-4 w-4 text-yellow-400 mr-1" />
                  <span className="text-sm text-gray-600">
                    {(dashboardData.provider.rating || 0).toFixed(1)} ({dashboardData.provider.totalReviews} reviews)
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4 text-center">
                  <div>
                    <p className="text-lg font-bold text-gray-900">{dashboardData.quickStats.responseRate}%</p>
                    <p className="text-xs text-gray-500">Response Rate</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900">{dashboardData.quickStats.completionRate}%</p>
                    <p className="text-xs text-gray-500">Completion Rate</p>
                  </div>
                </div>

                <button
                  onClick={() => router.push('/dashboard/provider/profile')}
                  className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                  Edit Profile
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                {quickActions.map((action, index) => (
                  <button
                    key={index}
                    onClick={action.action}
                    className="w-full flex items-center justify-between p-3 text-left hover:bg-gray-50 rounded-lg transition-colors group"
                  >
                    <div className="flex items-center min-w-0 flex-1">
                      <div className={`${action.color} p-2 rounded-lg mr-3 flex-shrink-0`}>
                        <action.icon className="h-4 w-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-gray-700 font-medium text-sm block truncate">{action.title}</span>
                        <p className="text-xs text-gray-500 truncate">{action.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center flex-shrink-0">
                      {action.count > 0 && (
                        <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 mr-2">
                          {action.count}
                        </span>
                      )}
                      <ChevronDown className="h-4 w-4 text-gray-400 rotate-[-90deg] group-hover:text-gray-600" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Performance Insights */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
              <h3 className="font-semibold text-gray-900 mb-4">This Month's Performance</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center min-w-0 flex-1">
                    <Target className="h-4 w-4 text-blue-500 mr-2 flex-shrink-0" />
                    <span className="text-gray-600 text-sm truncate">Response Rate</span>
                  </div>
                  <span className="font-medium text-gray-900 flex-shrink-0">{dashboardData.quickStats.responseRate}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center min-w-0 flex-1">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                    <span className="text-gray-600 text-sm truncate">Completion Rate</span>
                  </div>
                  <span className="font-medium text-gray-900 flex-shrink-0">{dashboardData.quickStats.completionRate}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center min-w-0 flex-1">
                    <Star className="h-4 w-4 text-yellow-500 mr-2 flex-shrink-0" />
                    <span className="text-gray-600 text-sm truncate">Avg. Rating</span>
                  </div>
                  <span className="font-medium text-gray-900 flex-shrink-0">{dashboardData.quickStats.avgRating}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center min-w-0 flex-1">
                    <Users className="h-4 w-4 text-purple-500 mr-2 flex-shrink-0" />
                    <span className="text-gray-600 text-sm truncate">Total Clients</span>
                  </div>
                  <span className="font-medium text-gray-900 flex-shrink-0">{dashboardData.quickStats.totalClients}</span>
                </div>
              </div>
            </div>

            {/* Earnings Summary */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Earnings</h3>
                <button
                  onClick={() => router.push('/dashboard/provider/earnings')}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  View Details
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Available Balance</p>
                  <p className="text-lg sm:text-xl font-bold text-green-600">
                    {formatCurrency(dashboardData.stats.availableBalance)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">This Week</p>
                  <p className="text-base sm:text-lg font-semibold text-gray-900">
                    {formatCurrency(dashboardData.stats.weeklyEarnings)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Pending Payments</p>
                  <p className="text-sm font-medium text-orange-600">
                    {formatCurrency(dashboardData.stats.pendingPayments)}
                  </p>
                </div>
                <button
                  onClick={() => router.push('/dashboard/provider/earnings')}
                  className="w-full bg-green-50 text-green-700 py-2 px-4 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium"
                >
                  Withdraw Funds
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Verification Modal */}
      {isStatusVerificationOpen && <StatusVerificationModal />}

      {/* Settings Modal */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Settings</h3>
              <button
                onClick={() => setIsSettingsModalOpen(false)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="text-center py-8">
              <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Settings panel coming soon</p>
              <button
                onClick={() => setIsSettingsModalOpen(false)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
