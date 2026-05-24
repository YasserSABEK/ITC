import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { decodeJwt } from '../lib/jwt';
import { User } from '@supabase/supabase-js';

export type SessionState = 'checking' | 'unauthenticated' | 'authenticated' | 'error';
export type UserRole = 'superadmin' | 'secretary' | 'teacher' | 'student';

export function useAuthSession() {
  const [sessionState, setSessionState] = useState<SessionState>('checking');
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check active session on mount
    const checkInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          throw error;
        }
        
        if (session) {
          handleSession(session);
        } else {
          setSessionState('unauthenticated');
        }
      } catch (err) {
        console.error('Error fetching initial session:', err);
        setSessionState('error');
      }
    };

    const handleSession = (session: any) => {
      if (!session || !session.user) {
        setSessionState('unauthenticated');
        setUserRole(null);
        setUser(null);
        return;
      }

      const currentUser = session.user;
      setUser(currentUser);

      // Parse role from metadata or token claims
      let role: UserRole | null = null;
      
      // 1. Try directly from user object app_metadata
      if (currentUser.app_metadata && currentUser.app_metadata.role) {
        role = currentUser.app_metadata.role as UserRole;
      }
      
      // 2. Fallback: decode JWT access token claims
      if (!role && session.access_token) {
        const decoded = decodeJwt(session.access_token);
        if (decoded && decoded.app_metadata && decoded.app_metadata.role) {
          role = decoded.app_metadata.role as UserRole;
        }
      }

      // 3. Last fallback: check user_metadata
      if (!role && currentUser.user_metadata && currentUser.user_metadata.role) {
        role = currentUser.user_metadata.role as UserRole;
      }

      // Verify if role is in our system
      if (role && ['superadmin', 'secretary', 'teacher', 'student'].includes(role)) {
        setUserRole(role);
        setSessionState('authenticated');
      } else {
        console.warn('Authenticated user contains no valid role claims:', role);
        setSessionState('error');
      }
    };

    checkInitialSession();

    // Listen for auth state transitions
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return { sessionState, userRole, user };
}
