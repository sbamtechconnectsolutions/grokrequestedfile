// File: C:\LUCACIFY PROJECT\lucacify-frontend\components\messaging\ConversationList.jsx
'use client';

import { useState, useEffect } from 'react';
import { Search, MessageSquare, RefreshCw, Users, Wifi, WifiOff, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useMessaging } from '@/hooks/useMessaging';
import toast from 'react-hot-toast';

const ConversationList = ({ userRole, onConversationSelect, onRefresh }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredConversations, setFilteredConversations] = useState([]);
  
  const {
    conversations,
    loading,
    error,
    isConnected,
    fetchConversations,
    unreadCounts,
    clearError
  } = useMessaging();

  // Filter conversations based on search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredConversations(conversations);
    } else {
      const filtered = conversations.filter(conversation => {
        const otherParticipant = getOtherParticipant(conversation);
        const searchLower = searchQuery.toLowerCase();
        
        return (
          otherParticipant?.name?.toLowerCase().includes(searchLower) ||
          conversation.latestMessage?.message?.toLowerCase().includes(searchLower)
        );
      });
      setFilteredConversations(filtered);
    }
  }, [conversations, searchQuery]);

  // Initial fetch
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Auto-refresh when coming back online
  useEffect(() => {
    if (isConnected && error) {
      clearError();
      fetchConversations();
    }
  }, [isConnected, error, clearError, fetchConversations]);

  const getOtherParticipant = (conversation) => {
    if (!conversation.otherParticipant) {
      // Fallback for older API structure
      const currentUserId = localStorage.getItem('currentUserId');
      if (conversation.latestMessage?.senderId?._id === currentUserId) {
        return conversation.latestMessage.recipientId;
      } else {
        return conversation.latestMessage.senderId;
      }
    }
    return conversation.otherParticipant;
  };

  const formatTime = (dateString) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);

      if (diffHours < 1) {
        return 'Just now';
      } else if (diffHours < 24) {
        return `${diffHours}h ago`;
      } else if (diffDays < 7) {
        return `${diffDays}d ago`;
      } else {
        return formatDistanceToNow(date, { addSuffix: true });
      }
    } catch {
      return '';
    }
  };

  const handleConversationClick = (conversation) => {
    const otherParticipant = getOtherParticipant(conversation);
    if (otherParticipant && onConversationSelect) {
      onConversationSelect({
        conversationId: conversation._id,
        userId: otherParticipant._id,
        userName: otherParticipant.name,
        userAvatar: otherParticipant.avatar,
        isOnline: otherParticipant.isOnline
      });
    }
  };

  const handleRetry = () => {
    clearError();
    fetchConversations();
  };

  if (loading && conversations.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-gray-600 text-sm">Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Connection Status & Search */}
      <div className="p-4 border-b border-gray-200 space-y-3">
        {/* Connection Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {isConnected ? (
              <div className="flex items-center space-x-1 text-green-600">
                <Wifi className="h-4 w-4" />
                <span className="text-xs font-medium">Connected</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1 text-red-500">
                <WifiOff className="h-4 w-4" />
                <span className="text-xs font-medium">Connecting...</span>
              </div>
            )}
          </div>
          
          <button
            onClick={onRefresh || fetchConversations}
            disabled={loading}
            className="p-1 text-gray-500 hover:text-blue-600 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          />
        </div>
      </div>

      {/* Error State */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg"
        >
          <div className="flex items-center justify-between">
            <p className="text-red-700 text-sm">{error}</p>
            <button
              onClick={handleRetry}
              className="text-red-600 text-sm font-medium hover:text-red-800"
            >
              Retry
            </button>
          </div>
        </motion.div>
      )}

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence>
          {filteredConversations.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-64 text-center px-4"
            >
              <MessageSquare className="h-12 w-12 text-gray-300 mb-3" />
              <h3 className="font-medium text-gray-900 mb-2">
                {searchQuery ? 'No matching conversations' : 'No conversations yet'}
              </h3>
              <p className="text-gray-500 text-sm">
                {searchQuery 
                  ? 'Try a different search term' 
                  : userRole === 'service_provider' 
                    ? 'Messages with customers will appear here when you have active bookings.'
                    : 'Start a conversation with a service provider or veterinarian.'
                }
              </p>
            </motion.div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredConversations.map((conversation, index) => {
                const otherParticipant = getOtherParticipant(conversation);
                const unreadCount = conversation.unreadCount || 0;
                const isOnline = otherParticipant?.isOnline;
                
                return (
                  <motion.button
                    key={conversation._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleConversationClick(conversation)}
                    className="w-full p-4 hover:bg-gray-50 transition-colors text-left group"
                  >
                    <div className="flex items-center space-x-3">
                      {/* Avatar with Online Status */}
                      <div className="relative flex-shrink-0">
                        <img
                          src={
                            otherParticipant?.avatar || 
                            `https://placehold.co/48x48/E5E7EB/6B7280?text=${otherParticipant?.name?.charAt(0) || 'U'}`
                          }
                          alt={otherParticipant?.name || 'User'}
                          className="h-12 w-12 rounded-full object-cover border-2 border-gray-200"
                          onError={(e) => {
                            e.currentTarget.src = `https://placehold.co/48x48/E5E7EB/6B7280?text=${otherParticipant?.name?.charAt(0) || 'U'}`;
                          }}
                        />
                        
                        {/* Online Indicator */}
                        <div className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                          isOnline ? 'bg-green-400' : 'bg-gray-300'
                        }`} />
                        
                        {/* Unread Count */}
                        {unreadCount > 0 && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center"
                          >
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </motion.span>
                        )}
                      </div>

                      {/* Conversation Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className={`font-medium truncate ${
                            unreadCount > 0 ? 'text-gray-900' : 'text-gray-700'
                          }`}>
                            {otherParticipant?.name || 'Unknown User'}
                          </h3>
                          
                          <div className="flex items-center space-x-1 text-xs text-gray-500">
                            {isOnline && (
                              <div className="w-2 h-2 bg-green-400 rounded-full" />
                            )}
                            <span>{formatTime(conversation.lastActivity || conversation.latestMessage?.createdAt)}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <p className={`text-sm truncate ${
                            unreadCount > 0 ? 'font-medium text-gray-900' : 'text-gray-500'
                          }`}>
                            {conversation.latestMessage?.message || 'No messages yet'}
                          </p>
                          
                          <div className="flex items-center space-x-1 ml-2">
                            {conversation.latestMessage?.isTrackingUpdate && (
                              <div className="w-2 h-2 bg-blue-400 rounded-full" title="Service Update" />
                            )}
                            {conversation.latestMessage?.isEmergency && (
                              <div className="w-2 h-2 bg-red-400 rounded-full" title="Emergency" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Info */}
      {filteredConversations.length > 0 && (
        <div className="p-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>{filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''}</span>
            <div className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>Last updated: {formatTime(new Date())}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConversationList;