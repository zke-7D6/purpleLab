import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User } from '../types';
import { mockApi } from '../data/mockApi';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  backendMode: 'api' | 'sandbox';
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
  const [backendMode, setBackendMode] = useState<'api' | 'sandbox'>('sandbox');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const mode = await mockApi.initConnection();
      if (!active) return;
      setBackendMode(mode);

      const savedToken = localStorage.getItem('purplelab_token');
      const savedUser = localStorage.getItem('purplelab_user');

      if (savedToken && savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser) as User;
          if (parsedUser && parsedUser.email) {
            mockApi.setToken(savedToken);
            if (mode === 'api') {
              const verifiedUser = await mockApi.verifySession();
              if (!active) return;
              if (verifiedUser) {
                setToken(savedToken);
                setUser(verifiedUser);
                localStorage.setItem('purplelab_user', JSON.stringify(verifiedUser));
              } else {
                mockApi.setToken(null);
                localStorage.removeItem('purplelab_token');
                localStorage.removeItem('purplelab_user');
              }
            } else {
              setToken(savedToken);
              setUser(parsedUser);
            }
          }
        } catch {
          localStorage.removeItem('purplelab_token');
          localStorage.removeItem('purplelab_user');
        }
      }

      if (active) setIsLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = (newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
    setBackendMode(mockApi.getMode());
    mockApi.setToken(newToken);
    localStorage.setItem('purplelab_token', newToken);
    localStorage.setItem('purplelab_user', JSON.stringify(newUser));
  };

  const login = async (email: string, pass: string) => {
    const res = await mockApi.login(email, pass);
    persistSession(res.token, res.user);
  };

  const demoLogin = async () => {
    const res = await mockApi.demoLogin();
    persistSession(res.token, res.user);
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
        backendMode,
        login,
        demoLogin,
        register,
        logout,
        isLoading,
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
