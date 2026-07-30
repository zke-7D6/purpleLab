import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { currentUser } from '../data/mockData';
import { mockApi } from '../data/mockApi';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (email: string, pass: string) => Promise<void>;
  register: (name: string, email: string, pass: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check localStorage for saved session
    const savedToken = localStorage.getItem('purplelab_token');
    const savedUser = localStorage.getItem('purplelab_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('purplelab_token');
        localStorage.removeItem('purplelab_user');
      }
    } else {
      // Default auto-login as demo user for convenient evaluation
      setToken('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.purplelab_demo_token');
      setUser(currentUser);
      localStorage.setItem('purplelab_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.purplelab_demo_token');
      localStorage.setItem('purplelab_user', JSON.stringify(currentUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, _pass: string) => {
    setIsLoading(true);
    try {
      const res = await mockApi.login(email);
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('purplelab_token', res.token);
      localStorage.setItem('purplelab_user', JSON.stringify(res.user));
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, _pass: string) => {
    setIsLoading(true);
    try {
      const res = await mockApi.register(name, email);
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('purplelab_token', res.token);
      localStorage.setItem('purplelab_user', JSON.stringify(res.user));
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('purplelab_token');
    localStorage.removeItem('purplelab_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && !!token,
        token,
        login,
        register,
        logout,
        isLoading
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
