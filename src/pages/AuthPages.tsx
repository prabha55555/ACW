import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'staff';
const TITLES: Record<Mode, string> = { login: 'Welcome back', register: 'Create account', forgot: 'Reset password', reset: 'Set a new password', staff: 'Staff login' };

const LOCK_KEY = 'aureson.signin';
const MAX_TRIES = 5, LOCK_MS = 60_000;
/** Seconds left on a sign-in lock, or 0. Per tab: the server's own rate limits are set in Supabase. */
function lockedFor(): number {
  try { const s = JSON.parse(sessionStorage.getItem(LOCK_KEY) || '{}'); const left = (s.until ?? 0) - Date.now(); return left > 0 ? Math.ceil(left / 1000) : 0; } catch { return 0; }
}
function recordAttempt(failed: boolean) {
  try {
    if (!failed) { sessionStorage.removeItem(LOCK_KEY); return; }
    const s = JSON.parse(sessionStorage.getItem(LOCK_KEY) || '{}'); const n = (s.n ?? 0) + 1;
    sessionStorage.setItem(LOCK_KEY, JSON.stringify(n >= MAX_TRIES ? { n: 0, until: Date.now() + LOCK_MS } : { n, until: 0 }));
  } catch { /* storage unavailable: no local lock */ }
}

export default function AuthPages({ mode }: { mode: Mode }) {
  const { signIn, signUp, sendReset, updatePassword, user, isAdmin, profile } = useAuth();
  const nav = useNavigate(); const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from || '/account';
  const [f, setF] = useState({ email: '', password: '', name: '', phone: '', confirm: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (mode !== 'reset') return;
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === 'PASSWORD_RECOVERY') setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, [mode]);
  useEffect(() => {
    if ((mode === 'login') && user) nav(from, { replace: true });
    if (mode === 'staff' && user && profile) {
      if (isAdmin) nav('/admin', { replace: true });
      else { setErr('This account does not have staff access.'); void supabase.auth.signOut(); }
    }
  }, [mode, user, isAdmin, profile, from, nav]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    let m: string | null = null;
    if (mode === 'login' || mode === 'staff') {
      const wait = lockedFor();
      if (wait) { setBusy(false); setErr(`Too many attempts. Try again in ${wait} seconds.`); return; }
      m = await signIn(f.email, f.password);
      recordAttempt(!!m);
    }
    else if (mode === 'register') {
      if (f.password.length < 8) m = 'Password must be at least 8 characters.';
      else { m = await signUp(f.email, f.password, f.name, f.phone); if (!m) setOk('Account created. Check your email to confirm, then sign in.'); }
    } else if (mode === 'forgot') { m = await sendReset(f.email); if (!m) setOk('If that email exists, a reset link is on its way.'); }
    else if (mode === 'reset') {
      if (f.password.length < 8) m = 'Password must be at least 8 characters.'; else if (f.password !== f.confirm) m = 'Passwords do not match.';
      else { m = await updatePassword(f.password); if (!m) { setOk('Password updated.'); setTimeout(() => nav('/account'), 900); } }
    }
    setBusy(false); if (m) setErr(m);
  };

  const needsEmail = mode !== 'reset';
  const needsPw = mode !== 'forgot';
  return (
    <div className="container-x grid min-h-[70vh] place-items-center py-12">
      <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="glass w-full max-w-md rounded-[2rem] p-8">
        <img src="/logo-mark.png" alt="" className="mx-auto h-12 w-auto" />
        <h1 className="h-display mt-4 text-center text-2xl">{TITLES[mode]}</h1>
        {mode === 'staff' && <p className="mt-1 text-center text-sm text-ink-500">Authorised staff only.</p>}
        {mode === 'reset' && !user && !recovery && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Open the reset link from your email to set a new password.</p>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'register' && (<>
            <div><label className="label" htmlFor="a-n">Full name</label><input id="a-n" required className="field" value={f.name} onChange={set('name')} autoComplete="name" /></div>
            <div><label className="label" htmlFor="a-p">Phone</label><input id="a-p" className="field" value={f.phone} onChange={set('phone')} autoComplete="tel" /></div>
          </>)}
          {needsEmail && <div><label className="label" htmlFor="a-e">Email</label><input id="a-e" type="email" required className="field" value={f.email} onChange={set('email')} autoComplete="email" /></div>}
          {needsPw && <div><label className="label" htmlFor="a-pw">{mode === 'reset' ? 'New password' : 'Password'}</label><input id="a-pw" type="password" required minLength={mode === 'login' || mode === 'staff' ? 1 : 8} className="field" value={f.password} onChange={set('password')} autoComplete={mode === 'login' || mode === 'staff' ? 'current-password' : 'new-password'} /></div>}
          {mode === 'reset' && <div><label className="label" htmlFor="a-c">Confirm password</label><input id="a-c" type="password" required className="field" value={f.confirm} onChange={set('confirm')} autoComplete="new-password" /></div>}
          {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
          {ok && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{ok}</p>}
          <button disabled={busy || (mode === 'reset' && !user)} className="btn btn-primary w-full">{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : mode === 'reset' ? 'Update password' : 'Sign in'}</button>
        </form>
        <div className="mt-5 space-y-1 text-center text-sm text-ink-500">
          {mode === 'login' && (<><p><Link to="/forgot-password" className="font-semibold text-brand-600">Forgot password?</Link></p><p>New here? <Link to="/register" className="font-semibold text-brand-600">Create an account</Link></p></>)}
          {mode === 'register' && <p>Already registered? <Link to="/login" className="font-semibold text-brand-600">Sign in</Link></p>}
          {(mode === 'forgot' || mode === 'staff') && <p><Link to="/login" className="font-semibold text-brand-600">Customer sign in</Link></p>}
        </div>
      </motion.div>
    </div>
  );
}
