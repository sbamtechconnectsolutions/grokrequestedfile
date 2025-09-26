// lib/api.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL;
if (!API_BASE_URL) {
  throw new Error('Missing NEXT_PUBLIC_API_BASE_URL or NEXT_PUBLIC_API_URL in .env');
}

// Helper to get auth headers with consistent token key
function getAuthHeaders() {
  const token = localStorage.getItem('lucacify-token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

// Handle auth errors globally
function handleAuthError(response: Response) {
  if (response.status === 401) {
    // Token expired or invalid - clean up all tokens
    localStorage.removeItem('lucacify-token');
    localStorage.removeItem('token');
    window.location.href = '/auth/login';
    throw new Error('Authentication required');
  }
}

export async function apiPost(path: string, data: any, requireAuth = false) {
  const headers = requireAuth ? getAuthHeaders() : { 'Content-Type': 'application/json' };
  
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(data),
  });

  if (requireAuth) {
    handleAuthError(res);
  }

  const contentType = res.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const text = await res.text();
    console.error(`Non-JSON response for POST ${path}:`, text);
    throw new Error(`Expected JSON, received: ${contentType}`);
  }
  
  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.message || 'API error');
  }
  return result;
}

export async function apiGet(path: string, requireAuth = false, options: RequestInit = {}) {
  const headers = requireAuth ? getAuthHeaders() : {};
  
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers,
    credentials: 'include',
    ...options,
  });

  if (requireAuth) {
    handleAuthError(res);
  }

  const contentType = res.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const text = await res.text();
    console.error(`Non-JSON response for GET ${path}:`, text);
    throw new Error(`Expected JSON, received: ${contentType}`);
  }
  
  if (!res.ok) {
    const result = await res.json().catch(() => ({ message: 'Unknown error' }));
    throw new Error(result.message || 'API error');
  }
  
  const result = await res.json();
  return result;
}

export async function apiPut(path: string, data: any, requireAuth = false) {
  const headers = requireAuth ? getAuthHeaders() : { 'Content-Type': 'application/json' };
  
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'PUT',
    headers,
    credentials: 'include',
    body: JSON.stringify(data),
  });

  if (requireAuth) {
    handleAuthError(res);
  }

  const contentType = res.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const text = await res.text();
    console.error(`Non-JSON response for PUT ${path}:`, text);
    throw new Error(`Expected JSON, received: ${contentType}`);
  }
  
  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.message || 'API error');
  }
  return result;
}

// Helper function for file uploads
export async function apiPostFile(path: string, formData: FormData, requireAuth = true) {
  const token = localStorage.getItem('lucacify-token');
  const headers: any = {};
  
  if (requireAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }
  
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    credentials: 'include',
    body: formData,
  });

  if (requireAuth) {
    handleAuthError(res);
  }

  const contentType = res.headers.get('content-type');
  if (!contentType || !contentType.includes('application/json')) {
    const text = await res.text();
    console.error(`Non-JSON response for POST ${path}:`, text);
    throw new Error(`Expected JSON, received: ${contentType}`);
  }
  
  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.message || 'API error');
  }
  return result;
}

// ===== AUTH ENDPOINTS =====
export const authApi = {
  register: (userData: { name: string; email: string; phone: string; password: string; role: string }) =>
    apiPost('/api/auth/register', userData),
  
  login: (credentials: { email: string; password: string }) =>
    apiPost('/api/auth/login', credentials),
  
  verifyOTP: (data: { email: string; otp: string }) =>
    apiPost('/api/auth/verify-otp', data),
  
  forgotPassword: (data: { email: string }) =>
    apiPost('/api/auth/forgot-password', data),
  
  resetPassword: (data: { token: string; newPassword: string }) =>
    apiPost('/api/auth/reset-password', data),
};

// ===== USER ENDPOINTS =====
export const userApi = {
  getDashboardData: () =>
    apiGet('/api/user/dashboard', true),
  
  getProfile: () =>
    apiGet('/api/user/profile', true),
  
  updateProfile: (data: { name?: string; phone?: string }) =>
    apiPut('/api/user/profile', data, true),
  
  getNotifications: (params?: { limit?: number; offset?: number }) => {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return apiGet(`/api/user/notifications${query}`, true);
  },
  
  markNotificationRead: (notificationId: string) =>
    apiPut(`/api/user/notifications/${notificationId}/read`, {}, true),
  
  getMessages: (params?: { limit?: number; offset?: number }) => {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return apiGet(`/api/user/messages${query}`, true);
  },
  
  getCart: () =>
    apiGet('/api/user/cart', true),
  
  getMetrics: () =>
    apiGet('/api/user/metrics', true),
};

// ===== SERVICE PROVIDER ENDPOINTS ===== 🆕 NEW SECTION
export const serviceProviderApi = {
  // Create service provider profile after user registration
  createProvider: (providerData: {
    displayName: string;
    about: string;
    services: string[];
    petTypes: string[];
    location?: {
      city?: string;
      state?: string;
      address?: string;
    };
    pricing?: {
      hourlyRate?: number;
      dayRate?: number;
    };
    businessInfo?: {
      isRegistered?: boolean;
      registrationNumber?: string;
    };
  }) => apiPost('/api/provider/create', providerData, true),

  // Get provider dashboard data
  getDashboard: () =>
    apiGet('/api/provider/dashboard', true),

  // Get provider profile
  getProfile: () =>
    apiGet('/api/provider/profile', true),

  // Update provider profile
  updateProfile: (data: {
    displayName?: string;
    about?: string;
    location?: any;
    serviceRadius?: number;
    experience?: any;
    certifications?: string[];
    businessInfo?: any;
    contactPreferences?: any;
  }) => apiPut('/api/provider/profile', data, true),

// Update services offered
  updateServices: (data: {
    services?: string[];
    pricing?: {
      hourlyRate?: number;
      dayRate?: number;
      customRates?: Array<{
        service: string;
        rate: number;
        unit: string;
      }>;
    };
  }) => apiPut('/api/provider/services', data, true),

  // Update root-level user profile data (dateOfBirth, gender, address)
  updateUserProfile: (data: {
    dateOfBirth?: string | null;
    gender?: string | null;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      country?: string;
      zipCode?: string;
    };
    name?: string;
    avatar?: string;
  }) => apiPut('/api/provider/user-profile', data, true),

  // Update availability schedule
  updateAvailability: (data: {
    availability: {
      [key: string]: {
        available: boolean;
        slots: Array<{ start: string; end: string }>;
      };
    };
  }) => apiPut('/api/provider/availability', data, true),

  // Upload provider profile image
  uploadImage: (imageFile: File) => {
    const formData = new FormData();
    formData.append('profileImage', imageFile);
    return apiPostFile('/api/provider/upload-image', formData, true);
  },

  // Get provider bookings
  getBookings: (params?: { 
    status?: string; 
    limit?: number; 
    page?: number; 
  }) => {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return apiGet(`/api/provider/bookings${query}`, true);
  },

  // Update booking status
  updateBookingStatus: (bookingId: string, data: {
    status: 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
    reason?: string;
  }) => apiPut(`/api/provider/bookings/${bookingId}/status`, data, true),
};

// ===== PET ENDPOINTS =====
export const petApi = {
  savePet: (petData: {
    name: string;
    type: string;
    gender?: string;
    size?: string;
    age?: string;
    breed?: string;
    description?: string;
    image_url?: string;
    has_health_issues?: boolean;
    has_allergies?: boolean;
    allergies?: Array<{
      name: string;
      drug_administered?: string;
      prescription?: string;
    }>;
  }) => apiPost('/api/pets', petData, true),
  
  getUserPets: () =>
    apiGet('/api/pets', true),
  
  getPetById: (petId: string) =>
    apiGet(`/api/pets/${petId}`, true),
  
  startOnboarding: (data: { petType: string }) =>
    apiPost('/api/pets/start', data, true),
  
  updatePetField: (petId: string, data: { field: string; value: any }) =>
    apiPut(`/api/pets/${petId}/update`, data, true),
  
  completeOnboarding: (petId: string) =>
    apiPost(`/api/pets/${petId}/complete`, {}, true),
};

// ===== UTILITY FUNCTIONS =====
export function getStoredToken() {
  return localStorage.getItem('lucacify-token');
}

export function setStoredToken(token: string) {
  localStorage.setItem('lucacify-token', token);
}

export function removeStoredToken() {
  localStorage.removeItem('lucacify-token');
  localStorage.removeItem('token'); // Clean up legacy token
}

export function isAuthenticated() {
  return !!getStoredToken();
}