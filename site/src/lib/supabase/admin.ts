'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

/**
 * Admin access is a Supabase Auth session whose user is in public.admins.
 * The database enforces it (RLS + is_admin()); this hook only decides what
 * the UI shows.
 */
export function useAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setIsAdmin(false);
      setChecking(false);
      return false;
    }
    const { data, error } = await supabase.rpc('is_admin');
    const admin = !error && data === true;
    setIsAdmin(admin);
    setChecking(false);
    return admin;
  }, []);

  useEffect(() => {
    refresh();
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      refresh();
    });
    return () => subscription.unsubscribe();
  }, [refresh]);

  /** Returns an error message, or null when signed in as an admin. */
  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return 'Wrong email or password.';
    const admin = await refresh();
    if (!admin) {
      await supabase.auth.signOut();
      return 'That account is not an admin.';
    }
    return null;
  }, [refresh]);

  const signOut = useCallback(async () => {
    await createClient().auth.signOut();
    setIsAdmin(false);
  }, []);

  return { isAdmin, checking, signIn, signOut };
}
