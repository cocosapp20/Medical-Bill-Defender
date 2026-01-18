'use client';

import { createContext, useContext, useEffect, useState, useCallback, useRef, ReactNode } from 'react';
import type { User, LoginCredentials, RegisterData } from '@/lib/types';
import { login as apiLogin, register as apiRegister, getCurrentUser, refreshToken as apiRefreshToken } from '@/lib/api';

const TOKEN_KEY = 'mbd_token';
const REFRESH_TOKEN_KEY = 'mbd_refresh_token';
const TOKEN_EXPIRY_KEY = 'mbd_token_expiry';

// Refresh token 5 minutes before expiry
const REFRESH_BUFFER_MS = 5 * 60 * 1000;

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isRefreshingRef = useRef(false);

  // Clear any scheduled refresh
  const clearRefreshTimeout = useCallback(() => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
      refreshTimeoutRef.current = null;
    }
  }, []);

  // Perform token refresh
  const performTokenRefresh = useCallback(async () => {
    if (isRefreshingRef.current) return;

    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!storedRefreshToken) {
      return;
    }

    isRefreshingRef.current = true;

    try {
      const response = await apiRefreshToken(storedRefreshToken);

      // Store new tokens
      localStorage.setItem(TOKEN_KEY, response.access_token);
      localStorage.setItem(REFRESH_TOKEN_KEY, response.refresh_token);

      // Calculate and store expiry time
      const expiryTime = Date.now() + response.expires_in * 1000;
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());

      setToken(response.access_token);

      // Schedule next refresh
      scheduleTokenRefresh(response.expires_in * 1000);

      console.log('Token refreshed successfully');
    } catch (err) {
      console.error('Token refresh failed:', err);
      // Refresh failed - clear auth state
      clearAuthState();
    } finally {
      isRefreshingRef.current = false;
    }
  }, []);

  // Schedule token refresh before expiry
  const scheduleTokenRefresh = useCallback((expiresInMs: number) => {
    clearRefreshTimeout();

    // Refresh 5 minutes before expiry, or immediately if less than 5 minutes left
    const refreshInMs = Math.max(expiresInMs - REFRESH_BUFFER_MS, 0);

    if (refreshInMs > 0) {
      refreshTimeoutRef.current = setTimeout(() => {
        performTokenRefresh();
      }, refreshInMs);
    } else {
      // Token is about to expire or already expired, refresh now
      performTokenRefresh();
    }
  }, [clearRefreshTimeout, performTokenRefresh]);

  // Clear all auth state
  const clearAuthState = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    clearRefreshTimeout();
  }, [clearRefreshTimeout]);

  // Initialize auth state from localStorage
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    const storedExpiry = localStorage.getItem(TOKEN_EXPIRY_KEY);

    if (storedToken && storedRefreshToken) {
      const expiryTime = storedExpiry ? parseInt(storedExpiry, 10) : 0;
      const now = Date.now();

      // Check if access token is still valid
      if (expiryTime > now) {
        setToken(storedToken);

        // Validate token by fetching current user
        getCurrentUser(storedToken)
          .then((userData) => {
            setUser(userData);
            // Schedule refresh based on remaining time
            scheduleTokenRefresh(expiryTime - now);
          })
          .catch(() => {
            // Token is invalid, try to refresh
            performTokenRefresh()
              .then(() => {
                const newToken = localStorage.getItem(TOKEN_KEY);
                if (newToken) {
                  return getCurrentUser(newToken);
                }
                throw new Error('No token after refresh');
              })
              .then((userData) => {
                setUser(userData);
              })
              .catch(() => {
                clearAuthState();
              });
          })
          .finally(() => {
            setIsLoading(false);
          });
      } else {
        // Access token expired, try to refresh
        performTokenRefresh()
          .then(() => {
            const newToken = localStorage.getItem(TOKEN_KEY);
            if (newToken) {
              setToken(newToken);
              return getCurrentUser(newToken);
            }
            throw new Error('No token after refresh');
          })
          .then((userData) => {
            setUser(userData);
          })
          .catch(() => {
            clearAuthState();
          })
          .finally(() => {
            setIsLoading(false);
          });
      }
    } else {
      setIsLoading(false);
    }

    // Cleanup on unmount
    return () => {
      clearRefreshTimeout();
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiLogin(credentials);
      setUser(response.user);
      setToken(response.token.access_token);

      // Store tokens
      localStorage.setItem(TOKEN_KEY, response.token.access_token);
      localStorage.setItem(REFRESH_TOKEN_KEY, response.token.refresh_token);

      // Calculate and store expiry time
      const expiryTime = Date.now() + response.token.expires_in * 1000;
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());

      // Schedule token refresh
      scheduleTokenRefresh(response.token.expires_in * 1000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [scheduleTokenRefresh]);

  const register = useCallback(async (data: RegisterData) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiRegister(data);
      setUser(response.user);
      setToken(response.token.access_token);

      // Store tokens
      localStorage.setItem(TOKEN_KEY, response.token.access_token);
      localStorage.setItem(REFRESH_TOKEN_KEY, response.token.refresh_token);

      // Calculate and store expiry time
      const expiryTime = Date.now() + response.token.expires_in * 1000;
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());

      // Schedule token refresh
      scheduleTokenRefresh(response.token.expires_in * 1000);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [scheduleTokenRefresh]);

  const logout = useCallback(() => {
    clearAuthState();
  }, [clearAuthState]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    error,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Higher-order component for protected routes
export function withAuth<P extends object>(
  WrappedComponent: React.ComponentType<P>
): React.FC<P> {
  return function WithAuthComponent(props: P) {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
        </div>
      );
    }

    if (!isAuthenticated) {
      // Redirect to login
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      return null;
    }

    return <WrappedComponent {...props} />;
  };
}
