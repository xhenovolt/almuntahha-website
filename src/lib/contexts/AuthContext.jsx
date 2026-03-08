'use client';

import { createContext, useContext } from 'react';

/**
 * AuthContext - Provides authentication system information
 * Allows components to determine which auth system to use (LMS or CMS)
 */
const AuthContext = createContext();

export function useAuthSystem() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthSystem must be used within AuthProvider');
  }
  return context;
}

export function AuthProvider({ children, system = 'lms' }) {
  const value = {
    system, // 'lms' or 'cms'
    isLMS: system === 'lms',
    isCMS: system === 'cms',
    getLoginPath: () => `/${system}/auth/login`,
    getRegisterPath: () => `/${system}/auth/register`,
    getDashboardPath: () => system === 'lms' ? '/dashboard' : '/cms/dashboard'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
