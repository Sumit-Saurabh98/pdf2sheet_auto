'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import apiClient from './api';

interface User {
  id: string;
  name: string;
  email: string;
  isVerified: boolean;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  verifyEmail: (code: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Fetch user profile - cookies are sent automatically
  const { data, error, mutate } = useSWR<{
    user: User;
  }>(
    '/auth/profile', // Always try to fetch profile - cookies will be sent automatically
    async () => {
      const result = await apiClient.getProfile();
      if (!result.success) {
        // If profile fetch fails, user is not authenticated
        throw new Error(result.message);
      }
      return result.data as { user: User };
    },
    {
      onSuccess: (userData) => {
        console.log('Auth: Profile loaded successfully', userData);
        setUser(userData.user);
        setIsLoading(false);
      },
      onError: (err) => {
        console.log('Auth: Profile load failed', err);
        setUser(null);
        setIsLoading(false);
      },
      shouldRetryOnError: false,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      // Only retry once on mount
      revalidateIfStale: false,
    }
  );

  // Safety timeout to prevent infinite loading
  useEffect(() => {
    if (isLoading) {
      const timeout = setTimeout(() => {
        console.log('Auth: Loading timeout reached, setting isLoading to false');
        setIsLoading(false);
      }, 10000); // 10 seconds timeout

      return () => clearTimeout(timeout);
    }
  }, [isLoading]);

  const login = async (email: string, password: string) => {
    try {
      const result = await apiClient.login({ email, password });
      if (!result.success) {
        return { success: false, error: result.message };
      }

      // Since login was successful, we know the user is authenticated
      // Set user data from login response and update loading state
      console.log('Login: Setting user data from login response');
      const userData = result.data?.user;
      if (userData) {
        setUser(userData);
        setIsLoading(false);
      }

      return { success: true };
    } catch (error) {
      console.log('Login: Error during login process', error);
      return { success: false, error: 'Login failed' };
    }
  };

  const register = async (name: string, email: string, password: string) => {
    try {
      const result = await apiClient.register({ name, email, password });
      if (!result.success) {
        return { success: false, error: result.message };
      }
      return { success: true, message: result.message };
    } catch (error) {
      return { success: false, error: 'Registration failed' };
    }
  };

  const logout = async () => {
    try {
      const result = await apiClient.logout();
      setUser(null);
      mutate(undefined, false); // Clear SWR cache
      router.push('/');
    } catch (error) {
      // Even if logout request fails, clear local state
      setUser(null);
      mutate(undefined, false);
      router.push('/');
    }
  };

  const verifyEmail = async (code: string) => {
    try {
      const result = await apiClient.verifyEmail(code);
      if (!result.success) {
        return { success: false, error: result.message };
      }
      return { success: true, message: result.message };
    } catch (error) {
      return { success: false, error: 'Verification failed' };
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    verifyEmail,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Higher-order component for protected routes
export function withAuth<T extends Record<string, unknown>>(
  WrappedComponent: React.ComponentType<T>
) {
  return function AuthenticatedComponent(props: T) {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !isAuthenticated) {
        router.push('/signin');
      }
    }, [isAuthenticated, isLoading, router]);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return null;
    }

    return <WrappedComponent {...props} />;
  };
}

// Higher-order component for guest-only routes (redirects authenticated users)
export function withGuest<T extends Record<string, unknown>>(
  WrappedComponent: React.ComponentType<T>
) {
  return function GuestComponent(props: T) {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && isAuthenticated) {
        router.push('/dashboard');
      }
    }, [isAuthenticated, isLoading, router]);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
        </div>
      );
    }

    if (isAuthenticated) {
      return null; // Will redirect via useEffect
    }

    return <WrappedComponent {...props} />;
  };
}
