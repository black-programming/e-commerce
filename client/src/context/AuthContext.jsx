import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setAccessToken, setUnauthorizedHandler } from '../services/api';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
  }, [clearSession]);

  // Restore session silently on app mount using HttpOnly refresh cookie
  useEffect(() => {
    let mounted = true;
    async function initAuth() {
      try {
        const result = await authService.refreshSession();
        if (mounted && result?.data?.accessToken) {
          setAccessToken(result.data.accessToken);
          setUser(result.data.user);
        }
      } catch {
        if (mounted) clearSession();
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    initAuth();
    return () => {
      mounted = false;
    };
  }, [clearSession]);

  const login = async (credentials) => {
    const result = await authService.login(credentials);
    setAccessToken(result.data.accessToken);
    setUser(result.data.user);
    return result.data.user;
  };

  const register = async (payload) => {
    const result = await authService.register(payload);
    setAccessToken(result.data.accessToken);
    setUser(result.data.user);
    return result.data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  };

  const updateUserProfile = async (payload) => {
    const result = await authService.updateProfile(payload);
    setUser(result.data.user);
    return result.data.user;
  };

  const refreshUser = async () => {
    const result = await authService.getMe();
    setUser(result.data.user);
    return result.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'ADMIN',
        isCustomer: user?.role === 'CUSTOMER',
        isLoading,
        login,
        register,
        logout,
        updateUserProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
