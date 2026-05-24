import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { useQueryClient } from '@tanstack/react-query';

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const logout = async () => {
    try {
      // Clear React Query cache immediately before sign out to prevent stale UI state
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error logging out from Supabase:', error);
      }
    } catch (e) {
      console.error('Unexpected error during logout:', e);
    } finally {
      // Force redirection back to login to ensure state clearing
      router.replace('/login');
    }
  };

  return { logout };
}

