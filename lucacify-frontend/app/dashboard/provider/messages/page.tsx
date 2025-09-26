'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Wifi, WifiOff, AlertCircle, Navigation, Users, MessageSquare, RefreshCw, CheckCircle, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageTabs from '@/components/messaging/MessageTabs';
import ChatWindow from '@/components/messaging/ChatWindow';
import { useMessaging } from '@/hooks/useMessaging';
import toast from 'react-hot-toast';

interface ConversationData {
  conversationId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  isOnline: boolean;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  isOnline: boolean;
  lastActive: string;
  location?: string;
  bookingCount?: number;
  canMessage?: boolean;
}

interface ProviderProfile {
  id: string;
  displayName: string;
  isVerified: boolean;
  status: string;
  verificationCode: string;
  primaryService?: string;
  services?: string[];
  about?: string;
  profileImage?: string;
  location?: {
    city?: string;
    state?: string;
  };
}

interface UserData {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  role: string;
  accountStatus: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
}

interface ProfileData {
  user: UserData;
  provider: ProviderProfile;
}

interface ConnectionState {
  isOnline: boolean;
  isConnected: boolean;
  retryCount: number;
  lastRetry: number;
}

const MAX_RETRY_ATTEMPTS = 0; // No automatic retries
const MANUAL_RETRY_COOLDOWN = 2000; // CHANGED: Reduced to 2 seconds for faster testing

export default function ProviderMessagesPage() {
  const router = useRouter();
  const [selectedConversation, setSelectedConversation] = useState<ConversationData | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [usersFetchError, setUsersFetchError] = useState<string | null>(null);
  const [profileFetchError, setProfileFetchError] = useState<string | null>(null);
  const [manualRetryLoading, setManualRetryLoading] = useState(false);
  const [lastManualRetry, setLastManualRetry] = useState(0);

  const [connectionState, setConnectionState] = useState<ConnectionState>({
    isOnline: navigator.onLine,
    isConnected: false,
    retryCount: 0,
    lastRetry: 0
  });

  const [unreadCounts, setUnreadCounts] = useState({
    messages: 0,
    notifications: 0
  });

  const {
    isConnected,
    connect,
    totalUnreadCount,
    clearActiveConversation
  } = useMessaging();

  // Responsive design handler
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    const resizeHandler = () => checkMobile();
    window.addEventListener('resize', resizeHandler);

    return () => window.removeEventListener('resize', resizeHandler);
  }, []);

  // Network status monitoring
  useEffect(() => {
    const handleOnline = () => {
      setConnectionState(prev => ({ ...prev, isOnline: true }));
    };

    const handleOffline = () => {
      setConnectionState(prev => ({ ...prev, isOnline: false, isConnected: false }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Retry connection with cooldown
  const handleRetryConnection = useCallback(async () => {
    // Unused but kept for compatibility
    return;
  }, []);

  // Fetch provider profile with single retry
  const fetchProviderProfile = useCallback(async (isRetry = false) => {
    try {
      setProfileFetchError(null);
      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/api/provider/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      if (data.success && data.data) {
        const { user, provider } = data.data;
        const isVerified = Boolean(
          provider.isVerified === true ||
          provider.status === 'active' ||
          provider.verificationStatus === 'verified'
        );
        const status = provider.status || 'under_review';

        console.log('Profile verification check:', {
          rawIsVerified: provider.isVerified,
          rawStatus: provider.status,
          computedIsVerified: isVerified,
          computedStatus: status
        });

        const profileData: ProfileData = {
          user: {
            id: user.id || user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            avatar: user.avatar,
            role: user.role,
            accountStatus: user.accountStatus,
            isEmailVerified: user.isEmailVerified,
            isPhoneVerified: user.isPhoneVerified
          },
          provider: {
            id: provider.id || provider._id || user.id,
            displayName: provider.displayName || user.name,
            isVerified: isVerified,
            status: status,
            verificationCode: provider.verificationCode || '',
            primaryService: provider.primaryService,
            services: provider.services || [],
            about: provider.about,
            profileImage: provider.profileImage || user.avatar,
            location: provider.location
          }
        };

        setProfileData(profileData);
        return profileData;
      } else {
        throw new Error(data.message || 'Invalid profile data received');
      }
    } catch (error) {
      console.error('Failed to fetch provider profile:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load provider profile';

      if (!isRetry) {
        return fetchProviderProfile(true);
      } else {
        setProfileFetchError(errorMessage);
        toast.error('Unable to load profile. Please refresh the page.');
        return null;
      }
    }
  }, [router]);

  // Fetch users with single retry
  const fetchUsers = useCallback(async (isRetry = false) => {
    try {
      setUsersFetchError(null);
      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        console.log('No token found for fetchUsers');
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const response = await fetch(`${apiUrl}/api/communication/users?limit=50&page=1`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('fetchUsers response:', data);

      if (data.success && data.data && Array.isArray(data.data)) {
        const formattedUsers: User[] = data.data.map((user: any) => ({
          id: user.id || user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          isOnline: Boolean(user.isOnline),
          lastActive: user.lastActive || user.joinedAt || new Date().toISOString(),
          location: user.location,
          bookingCount: user.bookingCount || 0,
          canMessage: user.canMessage !== false
        }));

        formattedUsers.sort((a, b) => {
          if (a.isOnline && !b.isOnline) return -1;
          if (!a.isOnline && b.isOnline) return 1;
          return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
        });

        setUsers(formattedUsers);
        console.log('Rendering user list:', { userCount: formattedUsers.length }); // ADDED: Debug user list rendering
      } else {
        throw new Error(data.message || 'No users data available');
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load users';

      if (!isRetry) {
        return fetchUsers(true);
      } else {
        setUsersFetchError(errorMessage);
        toast.error('Failed to load users. Please try refreshing.', {
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
      }
    }
  }, []);

  // Initialize messaging and data
  useEffect(() => {
    const initializeMessaging = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('lucacify-token');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        if (!isConnected && connectionState.isOnline) {
          try {
            await connect();
            setConnectionState(prev => ({ ...prev, isConnected: true }));
          } catch (error) {
            console.error('Initial connection failed:', error);
            setConnectionState(prev => ({ ...prev, isConnected: false }));
          }
        }

        try {
          await Promise.all([
            fetchProviderProfile(),
            fetchUsers()
          ]);
        } catch (error) {
          console.error('Data fetch failed during initialization:', error);
        }

        try {
          setUnreadCounts(prev => ({
            ...prev,
            messages: totalUnreadCount || 0
          }));
        } catch (error) {
          console.error('Unread count update failed:', error);
        }

      } catch (error) {
        console.error('Failed to initialize messaging:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeMessaging();
  }, [router]);

  // Start messaging conversation
  const startConversation = async (user: User) => {
    console.log('startConversation called for user:', { userId: user.id, userName: user.name }); // Debug
    try {
      // Fail fast if profileData is missing
      if (!profileData?.provider) {
        console.log('Profile data missing:', profileData); // Debug
        toast.error('Profile not loaded. Please refresh the page.', {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        return;
      }

      const { provider } = profileData;

      // Validate provider status
      if (!provider.isVerified) {
        console.log('Provider not verified:', provider.status); // Debug
        toast.error(`Your account must be verified to start conversations. Current status: ${provider.status}`, {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        return;
      }

      if (provider.status !== 'active' && provider.status !== 'approved') {
        console.log('Provider status invalid:', provider.status); // Debug
        toast.error(`Your account must be active to start conversations. Current status: ${provider.status}`, {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        return;
      }

      // Validate user
      if (!user.canMessage) {
        console.log('User cannot be messaged:', user); // Debug
        toast.error('You cannot message this user at this time.', {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        return;
      }

      // Show loading toast
      toast.loading(`Starting conversation with ${user.name}...`, {
        id: 'start-conversation',
        style: { background: '#F3F4F6', color: '#374151', border: '1px solid #D1D5DB' }
      });

      const token = localStorage.getItem('lucacify-token');
      if (!token) {
        console.log('No auth token found'); // Debug
        toast.error('Please log in to start a conversation.', {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        router.push('/auth/login');
        return;
      }

      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) {
        console.log('API URL missing'); // Debug
        toast.error('API configuration error. Please contact support.', {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        return;
      }

      const servicesList = provider.services && provider.services.length > 0
        ? provider.services.slice(0, 3).join(', ')
        : 'pet care services';

      const introMessage = `Hi ${user.name}! 

I'm ${provider.displayName}, a verified service provider at Lucacify Pet Care. I specialize in ${servicesList} and would love to help take care of your beloved pets.

Whether you need regular pet sitting, dog walking, pet grooming, or any other pet care services, I'm here to provide professional and loving care for your furry family members.

Would you like to discuss how I can help with your pet care needs?

Best regards,
${provider.displayName}
🐾 Verified Lucacify Service Provider`;

      console.log('Sending message:', { recipientId: user.id, content: introMessage }); // Debug

      const response = await fetch(`${apiUrl}/api/communication/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipientId: user.id,
          content: introMessage,
          messageType: 'text',
          subject: `Pet Care Services - Introduction from ${provider.displayName}`,
          priority: 'normal'
        })
      });

      const data = await response.json().catch(() => ({}));
      console.log('Message API response:', { status: response.status, data }); // CHANGED: More specific log

      if (!response.ok) {
        console.log('API error response:', data); // Debug
        if (data.code === 'CONTACT_INFO_BLOCKED') {
          toast.error(`Message blocked: ${data.message}`, {
            id: 'start-conversation',
            duration: 8000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }
        if (data.code === 'RECIPIENT_NOT_FOUND') {
          toast.error('Recipient not found. Please try another user.', {
            id: 'start-conversation',
            duration: 6000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }
        if (data.code === 'RECIPIENT_INACTIVE') {
          toast.error('Cannot message this user as their account is inactive.', {
            id: 'start-conversation',
            duration: 6000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }
        if (data.code === 'SENDER_INVALID') {
          toast.error('Your account is not valid for sending messages. Please contact support.', {
            id: 'start-conversation',
            duration: 6000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }
        if (data.code === 'COMMUNICATION_NOT_ALLOWED') { // ADDED: Handle new error code
          toast.error(`Cannot message this user: ${data.message || 'Communication not allowed.'}`, {
            id: 'start-conversation',
            duration: 6000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }
        if (data.code === 'RATE_LIMIT_EXCEEDED') { // ADDED: Handle rate limit
          toast.error(`Rate limit exceeded. Please try again after ${data.retryAfter || 60} seconds.`, {
            id: 'start-conversation',
            duration: 8000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }
        if (data.code === 'SEND_MESSAGE_ERROR') { // ADDED: Handle generic send error
          toast.error('Failed to send message. Please try again or contact support.', {
            id: 'start-conversation',
            duration: 6000,
            style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
          });
          return;
        }

        toast.error(data.message || 'Failed to start conversation. Please try again or contact support.', {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
        return;
      }

      if (data.success && data.data) {
        const conversationId = data.data.conversationId || `conv_${[provider.id, user.id].sort().join('_')}`; // CHANGED: Fallback to sorted IDs
        const conversationData: ConversationData = {
          conversationId,
          userId: user.id,
          userName: user.name,
          userAvatar: user.avatar || '',
          isOnline: user.isOnline
        };

        console.log('Conversation started:', conversationData); // Debug
        setSelectedConversation(conversationData);
        router.push(`/dashboard/provider/messages/${conversationId}`); // ADDED: Navigate to conversation
        toast.success(
          data.data.isServiceRequest
            ? `Service request sent to ${user.name}! They will receive your introduction and can accept to start a conversation.`
            : `Message sent to ${user.name}! They will receive your professional introduction.`,
          {
            id: 'start-conversation',
            duration: 5000,
            style: { background: '#ECFDF5', color: '#065F46', border: '1px solid #6EE7B7' }
          }
        );
      } else {
        console.log('Invalid API response:', data); // Debug
        toast.error('Failed to start conversation: Invalid response from server.', {
          id: 'start-conversation',
          duration: 6000,
          style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
        });
      }
    } catch (error) {
      console.error('Start conversation error:', error); // Debug
      toast.error(`Failed to start conversation: ${error instanceof Error ? error.message : 'Unknown error'}`, {
        id: 'start-conversation',
        duration: 6000,
        style: { background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
      });
    }
  };

  // Handle conversation selection
  const handleConversationSelect = (conversationData: ConversationData) => {
    setSelectedConversation(conversationData);
    router.push(`/dashboard/provider/messages/${conversationData.conversationId}`); // ADDED: Navigate to conversation
  };

  // Handle back button
  const handleBack = () => {
    if (isMobile && selectedConversation) {
      setSelectedConversation(null);
      clearActiveConversation();
      router.push('/dashboard/provider/messages'); // ADDED: Navigate to messages root
    } else {
      router.back();
    }
  };

  // Manual refresh function with cooldown
  const handleManualRefresh = async () => {
    const now = Date.now();
    if (now - lastManualRetry < MANUAL_RETRY_COOLDOWN) {
      const remainingTime = Math.ceil((MANUAL_RETRY_COOLDOWN - (now - lastManualRetry)) / 1000);
      toast.error(`Please wait ${remainingTime} seconds before retrying.`);
      return;
    }

    setManualRetryLoading(true);
    setLastManualRetry(now);

    if (!connectionState.isOnline) {
      toast.error('You are offline. Please check your internet connection.');
      setManualRetryLoading(false);
      return;
    }

    try {
      await Promise.all([
        fetchProviderProfile(),
        fetchUsers(),
        !isConnected ? connect() : Promise.resolve()
      ]);
      toast.success('Refreshed successfully');
    } catch (error) {
      console.error('Manual refresh error:', error);
      toast.error('Failed to refresh. Please try again.');
    } finally {
      setManualRetryLoading(false);
    }
  };

  // Render user list with better error states
  const renderUserList = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
          <p className="text-sm text-gray-500">Loading users...</p>
        </div>
      );
    }

    if (usersFetchError) {
      return (
        <div className="text-center py-8">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-3" />
          <p className="text-gray-700 font-medium mb-2">Failed to load users</p>
          <p className="text-sm text-gray-500 mb-4">{usersFetchError}</p>
          <button
            onClick={handleManualRefresh}
            disabled={manualRetryLoading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm flex items-center space-x-2 mx-auto disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${manualRetryLoading ? 'animate-spin' : ''}`} />
            <span>{manualRetryLoading ? 'Retrying...' : 'Try Again'}</span>
          </button>
        </div>
      );
    }

    if (users.length === 0) {
      return (
        <div className="text-center py-8">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-700 font-medium mb-2">No users available</p>
          <p className="text-sm text-gray-500 mb-4">There are no users to start conversations with at the moment.</p>
          <button
            onClick={handleManualRefresh}
            disabled={manualRetryLoading}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center space-x-1 mx-auto"
          >
            <RefreshCw className={`h-4 w-4 ${manualRetryLoading ? 'animate-spin' : ''}`} />
            <span>{manualRetryLoading ? 'Retrying...' : 'Refresh'}</span>
          </button>
        </div>
      );
    }

    console.log('Rendering user list:', { userCount: users.length }); // ADDED: Debug rendering
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between px-2">
          <h4 className="text-sm font-medium text-gray-700">
            Available Users ({users.length})
          </h4>
          <button
            onClick={handleManualRefresh}
            disabled={manualRetryLoading}
            className="text-blue-600 hover:text-blue-700 p-1 rounded-full hover:bg-blue-50 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${manualRetryLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto space-y-2 pr-2">
          {users.map((user) => (
            <motion.div
              key={`user-${user.id}`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center space-x-3 p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-all"
              onClick={() => {
                console.log('User clicked:', { userId: user.id, userName: user.name }); // Debug
                startConversation(user);
              }}
              data-testid={`user-${user.id}`} // ADDED: For testing click events
            >
              <div className="relative flex-shrink-0">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium overflow-hidden">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.style.display = 'none';
                        const nextElement = target.nextElementSibling as HTMLElement;
                        if (nextElement) {
                          nextElement.style.display = 'flex';
                        }
                      }}
                    />
                  ) : null}
                  <div className={`w-full h-full flex items-center justify-center ${user.avatar ? 'hidden' : 'flex'}`}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                </div>
                {user.isOnline && (
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {user.name}
                  </p>
                  {(user.bookingCount ?? 0) > 0 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      {user.bookingCount} booking{user.bookingCount !== 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  {user.isOnline ? 'Online now' : 'Recently active'}
                </p>
              </div>

              <MessageSquare className="h-4 w-4 text-gray-400 flex-shrink-0" />
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  // Render provider status
  const renderProviderStatus = () => {
    if (profileFetchError) {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <div className="flex items-start space-x-2">
            <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-red-800">Profile Error</p>
              <p className="text-xs text-red-700 mt-1">{profileFetchError}</p>
              <button
                onClick={handleManualRefresh}
                className="text-red-600 hover:text-red-800 text-xs font-medium mt-2 flex items-center space-x-1"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (!profileData) {
      return (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-400"></div>
            <p className="text-sm text-gray-600">Loading profile...</p>
          </div>
        </div>
      );
    }

    const { provider } = profileData;

    if (!provider.isVerified || (provider.status !== 'active' && provider.status !== 'approved')) {
      return (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <div className="flex items-start space-x-2">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-yellow-800">Account Status</p>
              <div className="text-xs text-yellow-700 mt-1 space-y-1">
                {!provider.isVerified && (
                  <p>• Account verification required</p>
                )}
                {provider.status !== 'active' && provider.status !== 'approved' && (
                  <p>• Account activation required (Status: {provider.status})</p>
                )}
                <p className="mt-2 text-yellow-600">Contact support to resolve these issues.</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
        <div className="flex items-center space-x-2">
          <CheckCircle className="h-5 w-5 text-green-600" />
          <div>
            <p className="text-sm font-medium text-green-800">Account Active</p>
            <p className="text-xs text-green-700">Ready to message customers</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              {(isMobile || !selectedConversation) && (
                <button
                  onClick={handleBack}
                  className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <ArrowLeft className="h-6 w-6" />
                </button>
              )}

              <div className="flex items-center space-x-3">
                <h1 className="text-xl md:text-2xl font-bold text-gray-900 truncate">
                  {selectedConversation && isMobile ? selectedConversation.userName : 'Messages'}
                </h1>

                <div className="flex items-center space-x-1">
                  {isConnected && connectionState.isOnline ? (
                    <div className="flex items-center space-x-1 text-green-600">
                      <Wifi className="h-4 w-4" />
                      <span className="text-xs hidden sm:inline">Connected</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1 text-red-500">
                      <WifiOff className="h-4 w-4" />
                      <span className="text-xs hidden sm:inline">
                        {!connectionState.isOnline ? 'Offline' : 'Disconnected'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {profileData?.provider && (
                <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-medium overflow-hidden">
                    {profileData.provider.profileImage ? (
                      <img
                        src={profileData.provider.profileImage}
                        alt={profileData.provider.displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      profileData.provider.displayName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="font-medium truncate max-w-32">
                    {profileData.provider.displayName}
                  </span>
                </div>
              )}

              {totalUnreadCount > 0 && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="bg-red-500 text-white text-xs rounded-full px-2 py-1 font-medium min-w-[1.5rem] text-center"
                >
                  {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
                </motion.div>
              )}

              <button
                onClick={handleManualRefresh}
                className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
                title="Refresh"
              >
                <RefreshCw className="h-5 w-5" />
              </button>

              <button
                onClick={() => router.push('/dashboard/provider')}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex h-[calc(100vh-160px)] bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">

          {/* Sidebar - Messages List */}
          <AnimatePresence mode="wait">
            {(!isMobile || !selectedConversation) && (
              <motion.div
                key="sidebar"
                initial={isMobile ? { x: 0 } : false}
                animate={isMobile ? { x: 0 } : {}}
                exit={isMobile ? { x: -300 } : {}}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className={`${isMobile ? 'w-full' : 'w-1/3 lg:w-1/4 xl:w-1/5'} border-r border-gray-200 flex flex-col min-w-0`}
              >
                <MessageTabs
                  userRole="service_provider"
                  onConversationSelect={handleConversationSelect}
                  unreadCounts={unreadCounts}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Chat Area */}
          <AnimatePresence mode="wait">
            {(!isMobile || selectedConversation) && (
              <motion.div
                key="chat"
                initial={isMobile ? { x: 300 } : false}
                animate={isMobile ? { x: 0 } : {}}
                exit={isMobile ? { x: 300 } : {}}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="flex-1 flex flex-col min-w-0"
              >
                {selectedConversation ? (
                  <ChatWindow
                    conversationData={selectedConversation}
                    onBack={handleBack}
                    userRole="service_provider"
                  />
                ) : (
                  !isMobile && (
                    <div className="flex-1 flex flex-col overflow-hidden">
                      <div className="flex-1 p-6 overflow-y-auto">
                        <div className="max-w-2xl mx-auto">
                          <div className="text-center mb-8">
                            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                              <MessageSquare className="w-10 h-10 text-green-600" />
                            </div>
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">
                              Start a Conversation
                            </h3>
                            <p className="text-gray-500 mb-6">
                              Select a user below to start messaging, or choose from your existing conversations in the sidebar.
                            </p>

                            {renderProviderStatus()}

                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                              <div className="flex items-start space-x-2">
                                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                                <div>
                                  <p className="text-sm font-medium text-yellow-800">Platform Communication Only</p>
                                  <p className="text-xs text-yellow-700 mt-1">
                                    For your safety and privacy, sharing contact information (phone numbers, emails, social media) is not allowed.
                                    All communication must remain within Lucacify's secure messaging system.
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="bg-gray-50 rounded-lg p-4">
                            {renderUserList()}
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-gray-200 p-4 bg-gray-50">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
                          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <div className="flex items-start space-x-3">
                              <MessageSquare className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                              <div>
                                <h4 className="text-sm font-medium text-green-900 mb-1">
                                  Message Customers
                                </h4>
                                <p className="text-xs text-green-700">
                                  Connect with pet owners and provide excellent service communication.
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-start space-x-3">
                              <Navigation className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                              <div>
                                <h4 className="text-sm font-medium text-blue-900 mb-1">
                                  Send Updates
                                </h4>
                                <p className="text-xs text-blue-700">
                                  Share real-time service progress and location updates.
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                            <div className="flex items-start space-x-3">
                              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                              <div>
                                <h4 className="text-sm font-medium text-yellow-900 mb-1">
                                  Emergency Support
                                </h4>
                                <p className="text-xs text-yellow-700">
                                  Mark urgent messages for priority handling and quick response.
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {!isConnected && connectionState.isOnline && (
          <motion.div
            key="connection-failed"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-50"
          >
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg">
              <div className="flex items-center space-x-3">
                <AlertCircle className="h-5 w-5 text-red-600" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800">Connection Lost</p>
                  <p className="text-xs text-red-600">Unable to connect to messaging service</p>
                </div>
                <button
                  onClick={handleManualRefresh}
                  disabled={manualRetryLoading}
                  className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1 rounded bg-red-100 hover:bg-red-200 transition-colors disabled:opacity-50"
                >
                  {manualRetryLoading ? 'Retrying...' : 'Retry'}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {!connectionState.isOnline && (
          <motion.div
            key="offline"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-50"
          >
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg">
              <div className="flex items-center space-x-3">
                <WifiOff className="h-5 w-5 text-red-600" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800">You're Offline</p>
                  <p className="text-xs text-red-600">Messages will sync when connection is restored</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50"
        >
          <div className="bg-white rounded-lg p-6 shadow-xl max-w-sm mx-4">
            <div className="flex items-center space-x-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <div>
                <p className="text-sm font-medium text-gray-900">Initializing Messages</p>
                <p className="text-xs text-gray-500">Setting up your messaging experience...</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}