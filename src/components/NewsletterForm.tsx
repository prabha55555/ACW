import { useState } from 'react';
import { useContent } from '../lib/content';

export default function NewsletterForm() {
  const title = useContent('newsletter_title'); const sub = useContent('newsletter_sub');
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const hp = String(new FormData(e.currentTarget).get('website') || ''); setBusy(true); setMsg(null);
    try {
      const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, website: hp, source: 'footer' }) });
      const j = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (!res.ok) setMsg({ ok: false, t: j.error || 'Could not subscribe.' }); else { setMsg({ ok: true, t: j.message || 'Check your inbox to confirm.' }); setEmail(''); }
    } catch { setMsg({ ok: false, t: 'Network error. Please try again.' }); } finally { setBusy(false); }
  };
  return (
    <div>
      <h3 className="font-display text-sm font-semibold uppercase tracking-widest text-ink">{title}</h3>
      <p className="mt-3 text-sm text-ink-500">{sub}</p>
      <form onSubmit={submit} className="mt-4 flex gap-2">
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <input type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" aria-label="Email address" className="min-w-0 flex-1 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm text-ink outline-none placeholder:text-ink-400 focus:border-brand-400" />
        <button disabled={busy} className="btn btn-primary btn-sm">{busy ? '…' : 'Join'}</button>
      </form>
      <p role="status" className={`mt-2 min-h-[1.25rem] text-xs ${msg?.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg?.t}</p>
    </div>
  );
}
