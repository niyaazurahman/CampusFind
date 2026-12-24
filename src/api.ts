import {
  AuthResponse,
  User,
  Item,
  Claim,
  Match,
  Notification,
  PlatformStats,
  PublicPlatformStats,
  ContentReport,
  ApiResponse,
  ClaimStatus,
} from './types';

const TOKEN_KEY = 'campusfind_token';

export const getStoredToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

export const setStoredToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

export const removeStoredToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
};

export const tokenStorage = {
  get: getStoredToken,
  set: setStoredToken,
  clear: removeStoredToken,
  remove: removeStoredToken,
};

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(endpoint, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || `HTTP error ${response.status}`,
        unverified: data.unverified,
        email: data.email,
        alreadyVerified: data.alreadyVerified,
        message: data.message,
      };
    }

    return data;
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Network communication failure',
    };
  }
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (payload: {
      name: string;
      email: string;
      password: string;
      confirmPassword?: string;
      role?: string;
      studentStaffId: string;
      department?: string;
      semester?: string;
      designation?: string;
      phone?: string;
    }) =>
      request<{ email: string; providerConfigured: boolean; verificationUrl?: string; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    verifyEmail: (token: string) =>
      request<{ message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    resendVerification: (email: string) =>
      request<{ message: string; providerConfigured?: boolean; verificationUrl?: string; token?: string }>('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    me: () => request<{ user: User }>('/api/auth/me'),
    forgotPassword: (email: string) =>
      request<{ demoResetToken?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    resetPassword: (email: string, token: string, newPassword: string) =>
      request<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token, newPassword }),
      }),
    updateProfile: (payload: Partial<User>) =>
      request<{ user: User; message?: string }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    changePassword: (payload: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
      request<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  },

  users: {
    getProfile: (id: string) => request<User>(`/api/users/${id}`),
    getReports: (id: string) => request<Item[]>(`/api/users/${id}/reports`),
    getClaims: (id: string) => request<Claim[]>(`/api/users/${id}/claims`),
  },

  items: {
    list: (params?: {
      type?: string;
      category?: string;
      location?: string;
      status?: string;
      search?: string;
      sortBy?: string;
      userId?: string;
    }) => {
      const qs = new URLSearchParams();
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          if (v) qs.append(k, v);
        });
      }
      return request<Item[]>(`/api/items?${qs.toString()}`);
    },
    getAll: () => request<Item[]>('/api/items'),
    getMy: () => request<Item[]>('/api/items?userId=ME'),
    getById: (id: string) => request<Item & { matchesCount: number }>(`/api/items/${id}`),
    create: (itemData: any) =>
      request<Item>('/api/items', {
        method: 'POST',
        body: JSON.stringify(itemData),
      }),
    update: (id: string, updates: any) =>
      request<Item>(`/api/items/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      }),
    delete: (id: string) =>
      request<{ message: string }>(`/api/items/${id}`, {
        method: 'DELETE',
      }),
    getMatches: (id: string) => request<Match[]>(`/api/items/${id}/matches`),
    report: (id: string, reason: string) =>
      request<{ message: string }>(`/api/items/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },

  claims: {
    submit: (payload: {
      itemId: string;
      verificationDetails: {
        uniqueIdentifyingDetail: string;
        approximatePurchaseDate?: string;
        additionalDescription: string;
        supportingInformation?: string;
      };
    }) =>
      request<Claim>('/api/claims', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    myClaims: () => request<Claim[]>('/api/claims/my'),
    getMy: () => request<Claim[]>('/api/claims/my'),
    getAll: () => request<Claim[]>('/api/admin/claims'),
    getItemClaims: (itemId: string) => request<Claim[]>(`/api/claims/item/${itemId}`),
    updateStatus: (id: string, status: ClaimStatus, adminRemarks?: string) =>
      request<Claim>(`/api/claims/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, adminRemarks }),
      }),
  },

  matches: {
    myMatches: () => request<Match[]>('/api/matches/my'),
    getMy: () => request<Match[]>('/api/matches/my'),
    dismiss: (id: string) =>
      request<Match>(`/api/matches/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'DISMISSED' }),
      }),
    updateStatus: (id: string, status: string) =>
      request<Match>(`/api/matches/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      }),
  },

  notifications: {
    list: () => request<Notification[]>('/api/notifications'),
    getAll: () => request<Notification[]>('/api/notifications'),
    markRead: (id: string) =>
      request<{ success: boolean }>(`/api/notifications/${id}/read`, {
        method: 'PUT',
      }),
    markAsRead: (id: string) =>
      request<{ success: boolean }>(`/api/notifications/${id}/read`, {
        method: 'PUT',
      }),
    markAllRead: () =>
      request<{ success: boolean }>('/api/notifications/read-all', {
        method: 'PUT',
      }),
    markAllAsRead: () =>
      request<{ success: boolean }>('/api/notifications/read-all', {
        method: 'PUT',
      }),
  },

  upload: {
    image: (image: string, filename?: string) =>
      request<{ url: string; filename: string; sizeBytes: number; mimeType: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ image, filename }),
      }),
  },

  stats: {
    get: () => request<PublicPlatformStats>('/api/stats'),
  },

  reports: {
    create: (itemId: string, reason: string) =>
      request<{ message: string }>(`/api/items/${itemId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },

  admin: {
    getStats: () => request<PlatformStats>('/api/admin/stats'),
    getUsers: () => request<User[]>('/api/admin/users'),
    updateUserRole: (id: string, role: string) =>
      request<User>(`/api/admin/users/${id}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      }),
    getAllClaims: () => request<Claim[]>('/api/admin/claims'),
    getAllItems: () => request<Item[]>('/api/admin/items'),
    deleteItem: (id: string) =>
      request<{ message: string }>(`/api/admin/items/${id}`, {
        method: 'DELETE',
      }),
    getReports: () => request<ContentReport[]>('/api/admin/reports'),
    updateReportStatus: (id: string, status: string) =>
      request<ContentReport>(`/api/admin/reports/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      }),
    resetDatabase: () =>
      request<{ message: string }>('/api/admin/reset-database', {
        method: 'POST',
      }),
  },
};
