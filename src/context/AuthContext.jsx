import React, { createContext, useContext, useEffect, useState } from 'react';
import * as authService from '../services/authService';
import { USE_MOCK_API } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    if (USE_MOCK_API) {
      const current = authService.getCurrentSessionUser();
      setUser(current);
      return current;
    }
    const current = await authService.fetchSessionUserFromBackend();
    setUser(current);
    return current;
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await refreshUser();
      if (mounted) setLoading(false);
    })();

    const handleSync = () => {
      const current = authService.getCurrentSessionUser();
      if (current) setUser(current);
    };
    window.addEventListener('drivemate:db-updated', handleSync);
    return () => {
      mounted = false;
      window.removeEventListener('drivemate:db-updated', handleSync);
    };
  }, []);

  const login = async (credentials) => {
    const loggedIn = await authService.login(credentials);
    setUser(loggedIn);
    return loggedIn;
  };

  const registerCustomer = async (payload) => {
    const created = await authService.registerCustomer(payload);
    setUser(created);
    return created;
  };

  const registerDriver = async (payload) => {
    const created = await authService.registerDriver(payload);
    setUser(created);
    return created;
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        registerCustomer,
        registerDriver,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
