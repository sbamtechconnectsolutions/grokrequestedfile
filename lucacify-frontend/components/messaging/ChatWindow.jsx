// File: C:\LUCACIFY PROJECT\lucacify-frontend\components\messaging\ChatWindow.jsx

'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, Phone, Video, MoreVertical, Send, Paperclip, Smile, X, Image, File, Mic, MicOff, Play, Pause } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useMessaging } from '@/hooks/useMessaging';
import VideoCallWindow from './VideoCallWindow';
import { MessageInput, MessageActions, CallControls, TypingIndicator } from './ChatWindowComponents';
import toast from 'react-hot-toast';

const ChatWindow = ({ 
  conversationData,
  onBack,
  userRole = 'user'
}) => {
  const {
    messages,
    loading,
    error,
    sendMessage,
    fetchMessages,
    markAsRead,
    handleTyping,
    isConnected,
    typingUsers
  } = useMessaging();

  // Chat state
  const [isLoadingMessages, setIsLoadingMessages] = useState(true);
  const [replyingTo, setReplyingTo] = useState(null);
  const [selectedMessages, setSelectedMessages] = useState(new Set());
  const [showMessageActions, setShowMessageActions] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);

  // Call state
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [incomingCall, setIncomingCall] = useState(null);
  const [isInCall, setIsInCall] = useState(false);
  const [callMinimized, setCallMinimized] = useState(false);
  const [callType, setCallType] = useState('video');

  // Media state
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  // Refs
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);

  const { conversationId, userId, userName, userAvatar, isOnline } = conversationData || {};

  // Get current user ID
  useEffect(() => {
    const userId = localStorage.getItem('currentUserId');
    if (userId) {
      setCurrentUserId(userId);
    }
  }, []);

  // Load messages when conversation changes
  useEffect(() => {
    if (userId && conversationId) {
      loadMessages();
    }
  }, [userId, conversationId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load messages
  const loadMessages = async () => {
    if (!userId) return;
    
    try {
      setIsLoadingMessages(true);
      await fetchMessages(conversationId, userId);
    } catch (error) {
      console.error('Error loading messages:', error);
      toast.error('Failed to load messages');
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Handle sending message
  const handleSendMessage = async (content) => {
    if (!userId || !content.text?.trim()) return;

    try {
      await sendMessage(userId, content.text, content.type || 'text');
      
      // Clear reply state
      if (replyingTo) {
        setReplyingTo(null);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  // Handle typing indicators
  const handleStartTyping = () => {
    if (conversationId && userId) {
      handleTyping(conversationId, userId);
    }
  };

  const handleStopTyping = () => {
    // Typing stop is handled automatically by the useMessaging hook
  };

  // Handle message actions
  const handleReply = (message) => {
    setReplyingTo(message);
    setShowMessageActions(null);
  };

  const handleForward = (message) => {
    // TODO: Implement forward functionality
    toast.success('Forward feature coming soon');
    setShowMessageActions(null);
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      // TODO: Implement delete message API
      toast.success('Delete feature coming soon');
      setShowMessageActions(null);
    } catch (error) {
      toast.error('Failed to delete message');
    }
  };

  // Call handling
  const handleVideoCall = () => {
    setCallType('video');
    setShowVideoCall(true);
    setIsInCall(true);
  };

  const handleVoiceCall = () => {
    setCallType('audio');
    setShowVideoCall(true);
    setIsInCall(true);
  };

  const handleEndCall = () => {
    setShowVideoCall(false);
    setIsInCall(false);
    setCallMinimized(false);
  };

  const toggleCallMinimize = () => {
    setCallMinimized(!callMinimized);
  };

  // File upload handling
  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;

    setUploadingFiles(true);
    try {
      for (const file of files) {
        // TODO: Implement file upload API
        console.log('Uploading file:', file.name);
      }
      toast.success('Files uploaded successfully');
    } catch (error) {
      console.error('File upload error:', error);
      toast.error('Failed to upload files');
    } finally {
      setUploadingFiles(false);
    }
  };

  // Message read handling
  const handleMessageRead = (messageId) => {
    markAsRead(messageId, conversationId);
  };

  // Format message time
  const formatMessageTime = (timestamp) => {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
      
      if (diffHours < 24) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } else {
        return formatDistanceToNow(date, { addSuffix: true });
      }
    } catch {
      return '';
    }
  };

  // Get message status icon
  const getMessageStatusIcon = (message) => {
    if (message.senderId?._id !== currentUserId) return null;
    
    if (message.isRead) {
      return <div className="w-3 h-3 rounded-full bg-blue-500" title="Read" />;
    } else if (message.isDelivered) {
      return <div className="w-3 h-3 rounded-full bg-gray-400" title="Delivered" />;
    } else {
      return <div className="w-3 h-3 rounded-full bg-gray-300" title="Sent" />;
    }
  };

  // Render message bubble
  const renderMessage = (message, index) => {
    const isOwnMessage = message.senderId?._id === currentUserId;
    const showAvatar = !isOwnMessage && (index === 0 || messages[index - 1]?.senderId?._id !== message.senderId?._id);
    const showTimestamp = index === 0 || 
      new Date(message.createdAt).getTime() - new Date(messages[index - 1]?.createdAt).getTime() > 300000; // 5 minutes

    return (
      <motion.div
        key={message._id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-4 group`}
      >
        <div className={`flex items-end space-x-2 max-w-xs lg:max-w-md ${isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''}`}>
          {/* Avatar */}
          {showAvatar && !isOwnMessage && (
            <img
              src={userAvatar || `https://placehold.co/32x32/E5E7EB/6B7280?text=${userName?.charAt(0) || 'U'}`}
              alt={userName}
              className="w-8 h-8 rounded-full flex-shrink-0"
              onError={(e) => {
                e.currentTarget.src = `https://placehold.co/32x32/E5E7EB/6B7280?text=${userName?.charAt(0) || 'U'}`;
              }}
            />
          )}
          
          {/* Message bubble */}
          <div className={`relative ${showAvatar && !isOwnMessage ? '' : 'ml-10'}`}>
            {/* Timestamp */}
            {showTimestamp && (
              <div className="text-xs text-gray-500 text-center mb-2">
                {formatMessageTime(message.createdAt)}
              </div>
            )}
            
            {/* Reply reference */}
            {message.replyTo && (
              <div className={`mb-1 p-2 rounded-lg border-l-2 text-xs ${
                isOwnMessage 
                  ? 'bg-blue-50 border-blue-300 text-blue-700' 
                  : 'bg-gray-50 border-gray-300 text-gray-600'
              }`}>
                <div className="font-medium">{message.replyTo.senderName}</div>
                <div className="truncate">{message.replyTo.message}</div>
              </div>
            )}

            <div
              className={`relative px-4 py-2 rounded-lg ${
                isOwnMessage
                  ? 'bg-blue-600 text-white rounded-br-sm'
                  : 'bg-gray-200 text-gray-900 rounded-bl-sm'
              } ${message.priority === 'urgent' ? 'ring-2 ring-red-400' : ''}`}
              onClick={() => !message.isRead && !isOwnMessage && handleMessageRead(message._id)}
            >
              {/* Message content */}
              <p className="text-sm whitespace-pre-wrap break-words">{message.message}</p>
              
              {/* Message metadata */}
              <div className={`flex items-center justify-end space-x-1 mt-1 ${
                isOwnMessage ? 'text-blue-100' : 'text-gray-500'
              }`}>
                <span className="text-xs">
                  {new Date(message.createdAt).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </span>
                {getMessageStatusIcon(message)}
              </div>

              {/* Priority indicator */}
              {message.priority === 'urgent' && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              )}
            </div>

            {/* Message actions */}
            <div className={`absolute top-0 ${isOwnMessage ? 'left-0 -translate-x-8' : 'right-0 translate-x-8'} opacity-0 group-hover:opacity-100 transition-opacity`}>
              <MessageActions
                message={message}
                onReply={handleReply}
                onForward={handleForward}
                onDelete={handleDeleteMessage}
                currentUserId={currentUserId}
              />
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  if (!conversationData) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-gray-500">
          <div className="text-4xl mb-4">💬</div>
          <p>Select a conversation to start messaging</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="flex items-center space-x-3">
          {/* Back button */}
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>

          {/* User info */}
          <div className="relative">
            <img
              src={userAvatar || `https://placehold.co/40x40/E5E7EB/6B7280?text=${userName?.charAt(0) || 'U'}`}
              alt={userName}
              className="w-10 h-10 rounded-full"
              onError={(e) => {
                e.currentTarget.src = `https://placehold.co/40x40/E5E7EB/6B7280?text=${userName?.charAt(0) || 'U'}`;
              }}
            />
            {isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-white rounded-full" />
            )}
          </div>

          <div>
            <h3 className="font-medium text-gray-900">{userName}</h3>
            <p className="text-sm text-gray-500">
              {isOnline ? 'Online' : 'Last seen recently'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2">
          {/* Call controls */}
          <CallControls
            onVideoCall={handleVideoCall}
            onVoiceCall={handleVoiceCall}
            isInCall={isInCall}
            onEndCall={handleEndCall}
            isMuted={isMuted}
            onToggleMute={() => setIsMuted(!isMuted)}
            isVideoEnabled={isVideoEnabled}
            onToggleVideo={() => setIsVideoEnabled(!isVideoEnabled)}
          />

          {/* More options */}
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <MoreVertical className="h-5 w-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Connection status */}
      {!isConnected && (
        <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2">
          <div className="flex items-center space-x-2 text-yellow-700">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-700"></div>
            <span className="text-sm">Reconnecting...</span>
          </div>
        </div>
      )}

      {/* Messages area */}
      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-2"
      >
        {isLoadingMessages ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading messages...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-red-600 mb-2">Failed to load messages</p>
              <button
                onClick={loadMessages}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Try again
              </button>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-gray-500">
              <div className="text-4xl mb-4">👋</div>
              <p className="text-lg font-medium">Start your conversation</p>
              <p className="text-sm">Send a message to {userName}</p>
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => renderMessage(message, index))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Typing indicator */}
      <TypingIndicator 
        typingUsers={Array.from(typingUsers).map(userId => ({ 
          id: userId, 
          name: userId === currentUserId ? 'You' : userName 
        }))}
      />

      {/* Reply banner */}
      <AnimatePresence>
        {replyingTo && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mx-4 mb-2 p-3 bg-blue-50 border-l-4 border-blue-400 rounded-r-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-900">
                  Replying to {replyingTo.senderId?._id === currentUserId ? 'yourself' : userName}
                </p>
                <p className="text-sm text-blue-700 truncate">{replyingTo.message}</p>
              </div>
              <button
                onClick={() => setReplyingTo(null)}
                className="p-1 hover:bg-blue-100 rounded"
              >
                <X className="h-4 w-4 text-blue-600" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message input */}
      <MessageInput
        onSendMessage={handleSendMessage}
        disabled={!isConnected || uploadingFiles}
        recipientId={userId}
        onStartTyping={handleStartTyping}
        onStopTyping={handleStopTyping}
        replyingTo={replyingTo}
      />

      {/* Video call window */}
      <AnimatePresence>
        {showVideoCall && (
          <VideoCallWindow
            roomName={`room_${Math.min(currentUserId, userId)}_${Math.max(currentUserId, userId)}`}
            recipientId={userId}
            recipientName={userName}
            callType={callType}
            onCallEnd={handleEndCall}
            isMinimized={callMinimized}
            onToggleMinimize={toggleCallMinimize}
          />
        )}
      </AnimatePresence>

      {/* File input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => handleFileUpload(Array.from(e.target.files))}
      />
    </div>
  );
};

export default ChatWindow;