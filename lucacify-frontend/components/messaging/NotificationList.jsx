// File: C:\LUCACIFY PROJECT\lucacify-frontend\components\messaging\NotificationList.jsx
'use client';

import { useState } from 'react';
import { Bell, CheckCircle, AlertCircle, Info, Star, Package, Calendar, RefreshCw, Trash2, MarkAsRead } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const NotificationList = ({ notifications = [], loading, onRefresh, onNotificationRead }) => {
  const [selectedNotifications, setSelectedNotifications] = useState(new Set());
  const [markingAsRead, setMarkingAsRead] = useState(false);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'booking':
      case 'booking_confirmed':
      case 'booking_cancelled':
        return Calendar;
      case 'message':
      case 'new_message':
        return Bell;
      case 'review':
      case 'review_request':
        return Star;
      case 'order':
      case 'order_confirmed':
        return Package;
      case 'system':
      case 'system_update':
        return Info;
      default:
        return Bell;
    }
  };

  const getNotificationColor = (type, priority) => {
    if (priority === 'urgent') return 'text-red-600 bg-red-100';
    
    switch (type) {
      case 'booking_confirmed':
      case 'order_confirmed':
        return 'text-green-600 bg-green-100';
      case 'booking_cancelled':
        return 'text-red-600 bg-red-100';
      case 'new_message':
        return 'text-blue-600 bg-blue-100';
      case 'review_request':
        return 'text-yellow-600 bg-yellow-100';
      case 'system':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-blue-600 bg-blue-100';
    }
  };

  const formatTime = (dateString) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true });
    } catch {
      return 'Unknown time';
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      try {
        const token = localStorage.getItem('lucacify-token');
        const apiUrl = process.env.NEXT_PUBLIC_API_URL;

        const response = await fetch(`${apiUrl}/api/user/notifications/${notification._id}/read`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          onNotificationRead(notification._id);
        }
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }

    // Navigate to related content if action URL exists
    if (notification.content?.actionUrl) {
      window.location.href = notification.content.actionUrl;
    }
  };

  const handleSelectNotification = (notificationId) => {
    setSelectedNotifications(prev => {
      const updated = new Set(prev);
      if (updated.has(notificationId)) {
        updated.delete(notificationId);
      } else {
        updated.add(notificationId);
      }
      return updated;
    });
  };

  const markSelectedAsRead = async () => {
    if (selectedNotifications.size === 0) return;

    try {
      setMarkingAsRead(true);
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;

      const promises = Array.from(selectedNotifications).map(notificationId =>
        fetch(`${apiUrl}/api/user/notifications/${notificationId}/read`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        })
      );

      await Promise.all(promises);
      
      selectedNotifications.forEach(notificationId => {
        onNotificationRead(notificationId);
      });
      
      setSelectedNotifications(new Set());
      toast.success('Notifications marked as read');
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      toast.error('Failed to mark notifications as read');
    } finally {
      setMarkingAsRead(false);
    }
  };

  const unreadNotifications = notifications.filter(n => !n.isRead);
  const readNotifications = notifications.filter(n => n.isRead);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-gray-600 text-sm">Loading notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h3 className="font-medium text-gray-900">Notifications</h3>
            {unreadNotifications.length > 0 && (
              <span className="bg-red-100 text-red-800 text-xs font-medium px-2 py-1 rounded-full">
                {unreadNotifications.length} new
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {selectedNotifications.size > 0 && (
              <button
                onClick={markSelectedAsRead}
                disabled={markingAsRead}
                className="flex items-center space-x-1 text-blue-600 text-sm hover:text-blue-700 disabled:opacity-50"
              >
                <CheckCircle className="h-4 w-4" />
                <span>Mark as read</span>
              </button>
            )}
            
            <button
              onClick={onRefresh}
              disabled={loading}
              className="p-1 text-gray-500 hover:text-blue-600 transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Notifications List */}
      <div className="flex-1 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center px-4">
            <Bell className="h-12 w-12 text-gray-300 mb-3" />
            <h3 className="font-medium text-gray-900 mb-2">No notifications</h3>
            <p className="text-gray-500 text-sm">
              You'll see notifications about bookings, messages, and updates here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {/* Unread Notifications */}
            {unreadNotifications.length > 0 && (
              <div>
                <div className="sticky top-0 bg-gray-50 px-4 py-2 border-b border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700">Unread</h4>
                </div>
                <AnimatePresence>
                  {unreadNotifications.map((notification, index) => {
                    const Icon = getNotificationIcon(notification.type);
                    const colorClasses = getNotificationColor(notification.type, notification.priority);
                    const isSelected = selectedNotifications.has(notification._id);
                    
                    return (
                      <motion.div
                        key={notification._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ delay: index * 0.05 }}
                        className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                          isSelected ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start space-x-3">
                          {/* Selection Checkbox */}
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleSelectNotification(notification._id);
                            }}
                            className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                          />

                          {/* Icon */}
                          <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${colorClasses}`}>
                            <Icon className="h-4 w-4" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900">
                                {notification.title}
                              </p>
                              <span className="text-xs text-gray-500">
                                {formatTime(notification.createdAt)}
                              </span>
                            </div>
                            
                            <p className="text-sm text-gray-600 mt-1">
                              {notification.message}
                            </p>

                            {notification.content?.actionText && (
                              <button className="mt-2 text-blue-600 text-sm font-medium hover:text-blue-700">
                                {notification.content.actionText} →
                              </button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}

            {/* Read Notifications */}
            {readNotifications.length > 0 && (
              <div>
                {unreadNotifications.length > 0 && (
                  <div className="sticky top-0 bg-gray-50 px-4 py-2 border-b border-gray-200">
                    <h4 className="text-sm font-medium text-gray-700">Earlier</h4>
                  </div>
                )}
                
                {readNotifications.map((notification, index) => {
                  const Icon = getNotificationIcon(notification.type);
                  const colorClasses = getNotificationColor(notification.type, notification.priority);
                  
                  return (
                    <motion.div
                      key={notification._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.02 }}
                      className="p-4 hover:bg-gray-50 transition-colors cursor-pointer opacity-75"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-start space-x-3">
                        {/* Icon */}
                        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${colorClasses} opacity-75`}>
                          <Icon className="h-4 w-4" />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-700">
                              {notification.title}
                            </p>
                            <span className="text-xs text-gray-400">
                              {formatTime(notification.createdAt)}
                            </span>
                          </div>
                          
                          <p className="text-sm text-gray-500 mt-1">
                            {notification.message}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div className="p-3 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>
              {notifications.length} notification{notifications.length !== 1 ? 's' : ''} total
            </span>
            {unreadNotifications.length > 0 && (
              <span className="text-red-600 font-medium">
                {unreadNotifications.length} unread
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationList;