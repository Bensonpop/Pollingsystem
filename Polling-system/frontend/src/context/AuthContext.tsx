import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '../services/auth.service';
import type { User } from '../services/auth.service';
import { jwtDecode } from 'jwt-decode';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (token: string) => void;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface JwtPayload {
  sub: string;
  email: string;
  role: 'admin' | 'user';
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Check for existing token on mount
    const token = authService.getToken();
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        const userData: User = {
          id: decoded.sub,
          email: decoded.email,
          role: decoded.role,
          name: '', // Will be populated from stored user or API
        };
        
        const storedUser = authService.getStoredUser();
        if (storedUser) {
          setUser(storedUser);
        } else {
          setUser(userData);
        }
      } catch (error) {
        console.error('Invalid token:', error);
        authService.logout();
      }
    }
    setLoading(false);
  }, []);

  const login = (token: string) => {
    // Clear all cached data before setting new user
    queryClient.clear();
    
    localStorage.setItem('token', token);
    try {
      const decoded = jwtDecode<JwtPayload>(token);
      const userData: User = {
        id: decoded.sub,
        email: decoded.email,
        role: decoded.role,
        name: decoded.email.split('@')[0], // Fallback name
      };
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
    } catch (error) {
      console.error('Failed to decode token:', error);
    }
  };

  const logout = () => {
    // Clear all cached data when logging out
    queryClient.clear();
    
    authService.logout();
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    login,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
