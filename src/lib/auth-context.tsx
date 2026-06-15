'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import Cookies from 'js-cookie';
import { createClient } from '@/lib/supabase/client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getStableUserId, rememberUserId } from '@/lib/user-id';
import { migrateTerritoriesForUser } from '@/lib/local-territories';

export interface LoopClaimUser {
  id: string;
  username: string;
  display_name: string;
}

interface AuthContextType {
  user: LoopClaimUser | null;
  loading: boolean;
  login: (username: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'loopclaim_user';
const COOKIE_NAME = 'loopclaim-auth';
const COOKIE_EXPIRY = 30; // days

function getSupabase(): SupabaseClient | null {
  try {
    return createClient();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<LoopClaimUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on mount (client-side only)
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsedUser = JSON.parse(stored) as LoopClaimUser;
        parsedUser.display_name = parsedUser.username;
        migrateTerritoriesForUser(parsedUser.username, parsedUser.id);
        setUser(parsedUser);
        // Keep middleware in sync when session is restored from localStorage
        Cookies.set(COOKIE_NAME, '1', { expires: COOKIE_EXPIRY });
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (username: string) => {
    const trimmedUsername = username.trim().toLowerCase();
    if (!trimmedUsername) {
      throw new Error('Username is required');
    }

    const supabase = getSupabase();
    let userData: LoopClaimUser;

    if (supabase) {
      // Check if user exists in Supabase
      const { data: existingUser } = await supabase
        .from('users')
        .select('id, username, display_name')
        .eq('username', trimmedUsername)
        .single();

      if (existingUser) {
        userData = {
          id: existingUser.id,
          username: existingUser.username,
          display_name: existingUser.username,
        };
        rememberUserId(existingUser.username, existingUser.id);
      } else {
        const stableId = getStableUserId(trimmedUsername);
        const newUser: LoopClaimUser = {
          id: stableId,
          username: trimmedUsername,
          display_name: trimmedUsername,
        };

        const { error: insertError } = await supabase
          .from('users')
          .insert({
            id: newUser.id,
            username: newUser.username,
            display_name: newUser.display_name,
          });

        if (insertError) {
          console.error('Error creating user:', insertError);
        }

        userData = newUser;
        rememberUserId(trimmedUsername, stableId);
      }
    } else {
      const stableId = getStableUserId(trimmedUsername);
      userData = {
        id: stableId,
        username: trimmedUsername,
        display_name: trimmedUsername,
      };
    }

    migrateTerritoriesForUser(userData.username, userData.id);

    // Store in localStorage
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    
    // Set cookie for middleware
    Cookies.set(COOKIE_NAME, '1', { expires: COOKIE_EXPIRY });

    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    Cookies.remove(COOKIE_NAME);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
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
