import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { currentUser } from '../data/mockData';
import { mockApi } from '../data/mockApi';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (email: string, pass: string) => Promise<void>;
  demoLogin: () => Promise<void>;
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
    const savedToken = localStorage.getItem('purplelab_token');
    const savedUser = localStorage.getItem('purplelab_user');

    if (savedToken && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser) as User;
        if (parsedUser && parsedUser.email) {
          setToken(savedToken);
          setUser(parsedUser);
          mockApi.setToken(savedToken);
        } else {
          localStorage.removeItem('purplelab_token');
          localStorage.removeItem('purplelab_user');
        }
      } catch {
        localStorage.removeItem('purplelab_token');
        localStorage.removeItem('purplelab_user');
      }
    }
    setIsLoading(false);
  }, []);

  const persistSession = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    mockApi.setToken(newToken);
    localStorage.setItem('purplelab_token', newToken);
    localStorage.setItem('purplelab_user', JSON.stringify(newUser));
  };

  const login = async (email: string, pass: string) => {
    const res = await mockApi.login(email, pass);
    persistSession(res.token, res.user);
  };

  const demoLogin = async () => {
    const res = await mockApi.login(currentUser.email, 'purplelab-demo');
    persistSession(res.token, currentUser);
  };

  const register = async (name: string, email: string, pass: string) => {
    const res = await mockApi.register(name, email, pass);
    persistSession(res.token, res.user);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    mockApi.setToken(null);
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
        demoLogin,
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
