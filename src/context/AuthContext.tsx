import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';
import { api, tokenStorage } from '../api';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<{ success: boolean; unverified?: boolean; email?: string; error?: string }>;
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
  }) => Promise<{ success: boolean; error?: string; email?: string; providerConfigured?: boolean; verificationUrl?: string; token?: string }>;
  logout: () => void;
  loginAsDemo: (role: UserRole) => Promise<boolean>;
  verifyEmail: (token: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  resendVerification: (email: string) => Promise<{ success: boolean; error?: string; message?: string; providerConfigured?: boolean; verificationUrl?: string; token?: string }>;
  updateProfile: (data: Partial<User>) => Promise<boolean>;
  changePassword: (payload: { currentPassword: string; newPassword: string; confirmPassword: string }) => Promise<boolean>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(tokenStorage.get());
  const [loading, setLoading] = useState<boolean>(true);
  const { showToast } = useToast();

  const refreshUser = useCallback(async () => {
    const storedToken = tokenStorage.get();
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await api.auth.me();
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        setToken(storedToken);
      } else {
        tokenStorage.remove();
        setUser(null);
        setToken(null);
      }
    } catch {
      tokenStorage.remove();
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, pass: string): Promise<{ success: boolean; unverified?: boolean; email?: string; error?: string }> => {
    setLoading(true);
    const res = await api.auth.login(email, pass);
    setLoading(false);

    if (res.success && res.data) {
      tokenStorage.set(res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      showToast(`Welcome back, ${res.data.user.name}!`, 'success');
      return { success: true };
    } else {
      if (res.unverified) {
        showToast('Please verify your email address before continuing.', 'warning');
        return {
          success: false,
          unverified: true,
          email: res.email || email,
          error: res.error || 'Please verify your email address before continuing.',
        };
      }
      showToast(res.error || 'Invalid email or password.', 'error');
      return {
        success: false,
        error: res.error || 'Invalid email or password.',
      };
    }
  };

  const register = async (payload: {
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
  }): Promise<{ success: boolean; error?: string; email?: string; providerConfigured?: boolean; verificationUrl?: string; token?: string }> => {
    setLoading(true);
    const res = await api.auth.register(payload);
    setLoading(false);

    if (res.success) {
      showToast('Registration successful! Please verify your email address.', 'success');
      return {
        success: true,
        email: res.email || payload.email,
        providerConfigured: res.providerConfigured,
        verificationUrl: res.verificationUrl,
        token: res.token,
      };
    } else {
      showToast(res.error || 'Registration failed', 'error');
      return {
        success: false,
        error: res.error || 'Registration failed',
      };
    }
  };

  const verifyEmail = async (token: string) => {
    return api.auth.verifyEmail(token);
  };

  const resendVerification = async (email: string) => {
    return api.auth.resendVerification(email);
  };

  const logout = () => {
    tokenStorage.remove();
    setUser(null);
    setToken(null);
    showToast('You have been signed out.', 'info');
  };

  const loginAsDemo = async (role: UserRole): Promise<boolean> => {
    const creds = {
      STUDENT: { email: 'student@campus.edu', pass: 'Password123!' },
      STAFF: { email: 'staff@campus.edu', pass: 'Password123!' },
      ADMIN: { email: 'admin@campus.edu', pass: 'Admin123!' },
      USER: { email: 'student@campus.edu', pass: 'Password123!' },
    }[role];

    const res = await login(creds.email, creds.pass);
    return res.success;
  };

  const updateProfile = async (data: Partial<User>): Promise<boolean> => {
    const res = await api.auth.updateProfile(data);
    if (res.success && res.data?.user) {
      setUser(res.data.user);
      showToast('Profile updated successfully.', 'success');
      return true;
    } else {
      showToast(res.error || 'Could not update profile', 'error');
      return false;
    }
  };

  const changePassword = async (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<boolean> => {
    const res = await api.auth.changePassword(payload);
    if (res.success) {
      showToast('Password changed successfully.', 'success');
      return true;
    } else {
      showToast(res.error || 'Failed to change password.', 'error');
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        loginAsDemo,
        verifyEmail,
        resendVerification,
        updateProfile,
        changePassword,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
