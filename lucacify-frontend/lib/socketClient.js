// File: C:\LUCACIFY PROJECT\lucacify-frontend\lib\socketClient.js
import { io } from 'socket.io-client';

class SocketClient {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.eventHandlers = new Map();
    this.connectionPromise = null;
  }

  async connect(token) {
    if (this.socket && this.isConnected) {
      return this.socket;
    }

    // Prevent multiple simultaneous connection attempts
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    this.connectionPromise = this.createConnection(token);
    return this.connectionPromise;
  }

  createConnection(token) {
    return new Promise((resolve, reject) => {
      const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || process.env.NEXT_PUBLIC_API_URL;
      
      if (!socketUrl) {
        reject(new Error('Socket URL not configured'));
        return;
      }

      const isProduction = process.env.NODE_ENV === 'production';

      this.socket = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        timeout: 20000,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        maxReconnectionAttempts: this.maxReconnectAttempts,
        forceNew: false,
        upgrade: true,
        autoConnect: true,
        
        // Production optimizations
        ...(isProduction && {
          rememberUpgrade: true,
          pingTimeout: 120000,
          pingInterval: 30000
        })
      });

      // Connection success
      this.socket.on('connect', () => {
        console.log('Socket.io connected:', this.socket.id);
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.connectionPromise = null;
        resolve(this.socket);
      });

      // Server confirmation
      this.socket.on('connected', (data) => {
        console.log('Server confirmed connection:', data);
        this.emit('connectionConfirmed', data);
      });

      // Connection error
      this.socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error.message);
        this.isConnected = false;
        
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          this.connectionPromise = null;
          reject(new Error(`Failed to connect after ${this.maxReconnectAttempts} attempts`));
        } else {
          this.reconnectAttempts++;
          this.emit('connectionError', { error, attempt: this.reconnectAttempts });
        }
      });

      // Disconnection
      this.socket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        this.isConnected = false;
        this.emit('disconnected', { reason });
        
        // Auto-reconnect for certain disconnect reasons
        if (reason === 'io server disconnect') {
          // Server initiated disconnect - attempt reconnect
          setTimeout(() => this.reconnect(token), 2000);
        }
      });

      // Reconnection events
      this.socket.on('reconnect', (attemptNumber) => {
        console.log('Socket reconnected after', attemptNumber, 'attempts');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emit('reconnected', { attempts: attemptNumber });
      });

      this.socket.on('reconnect_failed', () => {
        console.error('Socket reconnection failed');
        this.isConnected = false;
        this.emit('reconnectionFailed');
      });

      // Message events
      this.setupMessageHandlers();
      
      // Call events
      this.setupCallHandlers();
      
      // Error handling
      this.socket.on('error', (error) => {
        console.error('Socket error:', error);
        this.emit('error', error);
      });

      // Connection timeout
      setTimeout(() => {
        if (!this.isConnected && this.connectionPromise) {
          this.connectionPromise = null;
          reject(new Error('Connection timeout'));
        }
      }, 20000);
    });
  }

  setupMessageHandlers() {
    if (!this.socket) return;

    // New message received
    this.socket.on('new_message', (data) => {
      this.emit('messageReceived', data);
    });

    // Message sent confirmation
    this.socket.on('message_sent', (data) => {
      this.emit('messageSent', data);
    });

    // Message read receipt
    this.socket.on('message_read', (data) => {
      this.emit('messageRead', data);
    });

    // Conversation read
    this.socket.on('conversation_read', (data) => {
      this.emit('conversationRead', data);
    });

    // Typing indicators
    this.socket.on('user_typing', (data) => {
      this.emit('userTyping', data);
    });

    this.socket.on('user_stopped_typing', (data) => {
      this.emit('userStoppedTyping', data);
    });

    // Error handling
    this.socket.on('message_error', (error) => {
      this.emit('messageError', error);
    });
  }

  setupCallHandlers() {
    if (!this.socket) return;

    // Incoming call
    this.socket.on('incoming_call', (data) => {
      this.emit('incomingCall', data);
    });

    // Call response
    this.socket.on('call_response', (data) => {
      this.emit('callResponse', data);
    });

    // Call ended
    this.socket.on('call_ended', (data) => {
      this.emit('callEnded', data);
    });

    // Call error
    this.socket.on('call_error', (error) => {
      this.emit('callError', error);
    });
  }

  // Message methods
  sendMessage({ recipientId, content, messageType = 'text', conversationId }) {
    if (!this.isConnected) {
      throw new Error('Socket not connected');
    }

    this.socket.emit('send_message', {
      recipientId,
      content,
      messageType,
      conversationId
    });
  }

  markMessageRead(messageId, conversationId) {
    if (!this.isConnected) return;

    this.socket.emit('mark_message_read', {
      messageId,
      conversationId
    });
  }

  // Typing indicators
  startTyping(conversationId, recipientId) {
    if (!this.isConnected) return;

    this.socket.emit('typing_start', {
      conversationId,
      recipientId
    });
  }

  stopTyping(conversationId, recipientId) {
    if (!this.isConnected) return;

    this.socket.emit('typing_stop', {
      conversationId,
      recipientId
    });
  }

  // Call methods
  requestCall(recipientId, callType = 'video', roomName) {
    if (!this.isConnected) {
      throw new Error('Socket not connected');
    }

    this.socket.emit('call_request', {
      recipientId,
      callType,
      roomName
    });
  }

  respondToCall(callerId, accepted, roomName) {
    if (!this.isConnected) return;

    this.socket.emit('call_response', {
      callerId,
      accepted,
      roomName
    });
  }

  endCall(participantId, roomName) {
    if (!this.isConnected) return;

    this.socket.emit('call_end', {
      participantId,
      roomName
    });
  }

  // Room management
  joinConversation(conversationId) {
    if (!this.isConnected) return;

    this.socket.emit('join_conversation', conversationId);
  }

  leaveConversation(conversationId) {
    if (!this.isConnected) return;

    this.socket.emit('leave_conversation', conversationId);
  }

  // Event handling
  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event).add(handler);
  }

  off(event, handler) {
    if (this.eventHandlers.has(event)) {
      this.eventHandlers.get(event).delete(handler);
    }
  }

  emit(event, data) {
    if (this.eventHandlers.has(event)) {
      this.eventHandlers.get(event).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error('Error in event handler:', error);
        }
      });
    }
  }

  // Connection management
  async reconnect(token) {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.isConnected = false;
    this.connectionPromise = null;
    
    return this.connect(token);
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.isConnected = false;
    this.connectionPromise = null;
    this.eventHandlers.clear();
  }

  // Status getters
  get connected() {
    return this.isConnected && this.socket && this.socket.connected;
  }

  get socketId() {
    return this.socket?.id;
  }

  // Cleanup
  cleanup() {
    this.disconnect();
    this.eventHandlers.clear();
  }
}

// Create singleton instance
const socketClient = new SocketClient();

export default socketClient;