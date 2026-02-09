import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserData {
  id: string;
  username: string;
  email: string;
}

interface AuthContextValue {
  user: UserData | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const stored = await AsyncStorage.getItem('plex_user');
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load user', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const storedUsers = await AsyncStorage.getItem('plex_users');
      const users: UserData[] = storedUsers ? JSON.parse(storedUsers) : [];
      const found = users.find((u) => u.email === email);
      if (found) {
        setUser(found);
        await AsyncStorage.setItem('plex_user', JSON.stringify(found));
        return true;
      }
      const newUser: UserData = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        username: email.split('@')[0],
        email,
      };
      setUser(newUser);
      await AsyncStorage.setItem('plex_user', JSON.stringify(newUser));
      users.push(newUser);
      await AsyncStorage.setItem('plex_users', JSON.stringify(users));
      return true;
    } catch {
      return false;
    }
  };

  const signup = async (username: string, email: string, password: string): Promise<boolean> => {
    try {
      const newUser: UserData = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        username,
        email,
      };
      setUser(newUser);
      await AsyncStorage.setItem('plex_user', JSON.stringify(newUser));
      const storedUsers = await AsyncStorage.getItem('plex_users');
      const users: UserData[] = storedUsers ? JSON.parse(storedUsers) : [];
      users.push(newUser);
      await AsyncStorage.setItem('plex_users', JSON.stringify(users));
      return true;
    } catch {
      return false;
    }
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem('plex_user');
  };

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      signup,
      logout,
    }),
    [user, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
