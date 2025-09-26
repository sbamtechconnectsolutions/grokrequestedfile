// C:\LUCACIFY PROJECT\lucacify-frontend\app\dashboard\user\messages\page.tsx

'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Wifi, WifiOff } from 'lucide-react';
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
}

export default function UserMessagesPage() {
  const router = useRouter();
  const [selectedConversation, setSelectedConversation] = useState<ConversationData | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isOnline, setIsOnline] = useState(true);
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

  // Check if mobile screen
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Check network status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (!isConnected) {
        connect();
      }
    };
    
    const handleOffline = () => {
      setIsOnline(false);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [isConnected, connect]);

  // Initialize Socket.io connection and fetch user profile
  useEffect(() => {
    const initializeMessaging = async () => {
      try {
        const token = localStorage.getItem('lucacify-token');
        if (!token) {
          router.push('/auth/login');
          return;
        }

        // Connect to Socket.io
        if (!isConnected) {
          await connect();
        }

        // Fetch user profile
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;
        const response = await fetch(`${apiUrl}/api/user/profile`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setUserProfile(data.data);
          }
        }

        // Update unread counts
        setUnreadCounts(prev => ({
          ...prev,
          messages: totalUnreadCount
        }));

      } catch (error) {
        console.error('Failed to initialize messaging:', error);
        toast.error('Failed to connect to messaging service');
      }
    };

    initializeMessaging();
  }, [connect, isConnected, router, totalUnreadCount]);

  // Handle conversation selection
  const handleConversationSelect = (conversationData: ConversationData) => {
    setSelectedConversation(conversationData);
  };

  // Handle back button
  const handleBack = () => {
    if (isMobile && selectedConversation) {
      setSelectedConversation(null);
      clearActiveConversation();
    } else {
      router.back();
    }
  };

  // Handle page refresh/unread count updates
  const handleRefresh = () => {
    if (!isConnected) {
      connect();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              {/* Back button - always visible on mobile, visible when no conversation selected on desktop */}
              {(isMobile || !selectedConversation) && (
                <button
                  onClick={handleBack}
                  className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <ArrowLeft className="h-6 w-6" />
                </button>
              )}
              
              <div className="flex items-center space-x-2">
                <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                  {selectedConversation && isMobile ? selectedConversation.userName : 'Messages'}
                </h1>
                
                {/* Connection status indicator */}
                <div className="flex items-center space-x-1">
                  {isConnected && isOnline ? (
                    <div className="flex items-center space-x-1 text-green-600">
                      <Wifi className="h-4 w-4" />
                      <span className="text-xs hidden sm:inline">Connected</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1 text-red-500">
                      <WifiOff className="h-4 w-4" />
                      <span className="text-xs hidden sm:inline">
                        {!isOnline ? 'Offline' : 'Connecting...'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Notification badge */}
            {totalUnreadCount > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="bg-red-500 text-white text-xs rounded-full px-2 py-1 font-medium"
              >
                {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex h-[calc(100vh-200px)] bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          
          {/* Desktop Layout or Mobile Sidebar */}
          <AnimatePresence mode="wait">
            {(!isMobile || !selectedConversation) && (
              <motion.div
                key="sidebar"
                initial={isMobile ? { x: 0 } : false}
                animate={isMobile ? { x: 0 } : {}}
                exit={isMobile ? { x: -300 } : {}}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className={`${isMobile ? 'w-full' : 'w-1/3 lg:w-1/4'} border-r border-gray-200 flex flex-col`}
              >
                <MessageTabs
                  userRole="user"
                  onConversationSelect={handleConversationSelect}
                  unreadCounts={unreadCounts}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Desktop Chat Area or Mobile Chat Window */}
          <AnimatePresence mode="wait">
            {(!isMobile || selectedConversation) && (
              <motion.div
                key="chat"
                initial={isMobile ? { x: 300 } : false}
                animate={isMobile ? { x: 0 } : {}}
                exit={isMobile ? { x: 300 } : {}}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="flex-1 flex flex-col"
              >
                {selectedConversation ? (
                  <ChatWindow
                    conversationData={selectedConversation}
                    onBack={handleBack}
                    userRole="user"
                  />
                ) : (
                  // Empty state for desktop
                  !isMobile && (
                    <div className="flex-1 flex items-center justify-center bg-gray-50">
                      <div className="text-center max-w-md mx-auto px-6">
                        <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                          <svg className="w-10 h-10 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                        </div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-3">
                          Select a conversation
                        </h3>
                        <p className="text-gray-500 mb-6">
                          Choose a conversation from the sidebar to start messaging, or create a new conversation with a service provider or veterinary doctor.
                        </p>
                        <div className="space-y-3">
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-start space-x-3">
                              <div className="flex-shrink-0">
                                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                </svg>
                              </div>
                              <div className="text-left">
                                <h4 className="text-sm font-medium text-blue-900 mb-1">
                                  Start New Conversations
                                </h4>
                                <p className="text-xs text-blue-700">
                                  Click "Find Provider/Doctor" to discover service providers and veterinary doctors for your pet care needs.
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

      {/* Connection Status Toast */}
      {!isConnected && isOnline && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-lg"
          >
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-600"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-800">Reconnecting...</p>
                <p className="text-xs text-yellow-600">Trying to restore messaging connection</p>
              </div>
              <button
                onClick={handleRefresh}
                className="text-yellow-600 hover:text-yellow-800 text-sm font-medium"
              >
                Retry
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Offline Status */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-50 border border-red-200 rounded-lg p-3 shadow-lg"
          >
            <div className="flex items-center space-x-2">
              <WifiOff className="h-4 w-4 text-red-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">You're offline</p>
                <p className="text-xs text-red-600">Messages will be sent when connection is restored</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Success Connection Toast */}
      {isConnected && isOnline && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="bg-green-50 border border-green-200 rounded-lg p-3 shadow-lg"
            style={{ display: 'none' }} // Hidden by default, shown only when connection is restored
          >
            <div className="flex items-center space-x-2">
              <Wifi className="h-4 w-4 text-green-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800">Connected</p>
                <p className="text-xs text-green-600">Real-time messaging is active</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}