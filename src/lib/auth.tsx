import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './supabase';
import type { Profile } from './types';

interface AuthCtx {
  session: Session | null; user: User | null; profile: Profile | null; loading: boolean; isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, fullName: string, phone: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  sendReset: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  refreshProfile: () => Promise<void>;
}
const Ctx = createContext<AuthCtx | null>(null);

/** Auth messages for people, never the provider's raw text. */
export function friendlyAuthError(msg?: string | null): string | null {
  if (!msg) return null;
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'Email or password is incorrect.';
  if (m.includes('email not confirmed')) return 'Confirm your email first. Check your inbox for the link.';
  if (m.includes('already') || m.includes('registered')) return 'An account with this email already exists.';
  if (m.includes('rate') || m.includes('too many') || m.includes('security purposes')) return 'Too many attempts. Wait a minute and try again.';
  return 'Something went wrong. Please try again.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const loadProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) { setProfile(null); return; }
    const { data } = await supabase.from('profiles').select('id,email,full_name,phone,role').eq('id', uid).maybeSingle();
    setProfile((data as Profile) ?? null);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfile(data.session?.user.id).finally(() => setLoading(false));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, s) => {
      setSession(s);
      // Defer to avoid deadlocking the auth callback.
      setTimeout(() => loadProfile(s?.user.id), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const value = useMemo<AuthCtx>(() => ({
    session, user: session?.user ?? null, profile, loading, isAdmin: profile?.role === 'admin',
    signIn: async (email, password) => friendlyAuthError((await supabase.auth.signInWithPassword({ email, password })).error?.message),
    signUp: async (email, password, fullName, phone) =>
      friendlyAuthError((await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, phone }, emailRedirectTo: window.location.origin + '/login' } })).error?.message),
    signOut: async () => { await supabase.auth.signOut(); },
    sendReset: async (email) =>
      friendlyAuthError((await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/reset-password' })).error?.message),
    updatePassword: async (password) => friendlyAuthError((await supabase.auth.updateUser({ password })).error?.message),
    refreshProfile: () => loadProfile(session?.user.id),
  }), [session, profile, loading, loadProfile]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
