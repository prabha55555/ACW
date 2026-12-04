import { useEffect, useMemo, useState } from 'react';
import { Download, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { callFunction } from '../../lib/api';
import { dateFmt } from '../../lib/format';
import type { Subscriber } from '../../lib/types';

interface Campaign { id: string; subject: string; sent_count: number; created_at: string }
export default function AdminSubscribers() {
  const [subs, setSubs] = useState<Subscriber[]>([]); const [camps, setCamps] = useState<Campaign[]>([]);
  const [subject, setSubject] = useState(''); const [body, setBody] = useState(''); const [test, setTest] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [q, setQ] = useState('');
  const load = () => { supabase.from('subscribers').select('*').order('created_at', { ascending: false }).limit(5000).then(({ data }) => setSubs((data ?? []) as Subscriber[])); supabase.from('newsletter_campaigns').select('id,subject,sent_count,created_at').order('created_at', { ascending: false }).limit(20).then(({ data }) => setCamps((data ?? []) as Campaign[])); };
  useEffect(load, []);
  const confirmed = subs.filter((s) => s.is_subscribed); const pending = subs.filter((s) => !s.is_subscribed && !s.unsubscribed_at);
  const list = useMemo(() => subs.filter((s) => !q || s.email.includes(q.toLowerCase())), [subs, q]);
  const csv = () => {
    const rows = ['email,status,source,joined', ...subs.map((s) => [s.email, s.is_subscribed ? 'subscribed' : s.unsubscribed_at ? 'unsubscribed' : 'pending', s.source ?? '', s.created_at.slice(0, 10)].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'subscribers.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  const send = async (testTo?: string) => {
    setMsg(''); if (!testTo && !confirm(`Send this email to ${confirmed.length} subscribers now? This cannot be undone.`)) return;
    setBusy(true);
    try { const r = await callFunction<{ ok: boolean; sent: number }>('send-newsletter', { subject, body, testTo }); setMsg(r.ok ? (testTo ? `Test sent to ${testTo} ✓` : `Sent to ${r.sent} subscribers ✓`) : 'Sending failed. Check the Resend settings.'); if (!testTo && r.ok) { setSubject(''); setBody(''); load(); } }
    catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div><h1 className="h-display text-3xl">Subscribers & offers email</h1>
      <p className="text-sm text-ink-500">People join from the website footer and must confirm by email first. Every email you send has an unsubscribe link.</p>
      <div className="mt-5 grid grid-cols-3 gap-4">{[['Subscribed', confirmed.length], ['Awaiting confirmation', pending.length], ['Unsubscribed', subs.length - confirmed.length - pending.length]].map(([k, v]) => <div key={String(k)} className="gloss-card p-4"><div className="relative z-10"><p className="text-[11px] uppercase tracking-wider text-ink-500">{k}</p><p className="mt-1 font-display text-2xl font-bold">{v}</p></div></div>)}</div>
      <section className="glass mt-6 space-y-3 rounded-3xl p-5 sm:p-6"><h2 className="font-display font-semibold">Write an email</h2>
        <div><label className="label" htmlFor="nl-s">Subject</label><input id="nl-s" className="field" maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
        <div><label className="label" htmlFor="nl-b">Message</label><textarea id="nl-b" rows={7} className="field" maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} placeholder={'New gym shorts are here!\n\nUse code WELCOME10 for 10% off this week.\nhttps://yourshop.com/shop'} /><p className="mt-1 text-xs text-ink-500">Blank line = new paragraph. Links turn clickable automatically.</p></div>
        <div className="flex flex-wrap items-center gap-2"><input className="field !w-60 !py-2" type="email" placeholder="Send a test to…" aria-label="Test email address" value={test} onChange={(e) => setTest(e.target.value)} /><button className="btn btn-ghost btn-sm" disabled={busy || !test} onClick={() => send(test)}>Send test</button>
          <button className="btn btn-primary btn-sm ml-auto" disabled={busy || !confirmed.length} onClick={() => send()}><Send size={14} /> Send to {confirmed.length}</button></div>
        <p role="status" className="min-h-[1.25rem] text-sm text-brand-600">{msg}</p></section>
      {camps.length > 0 && <section className="mt-6"><h2 className="font-display font-semibold">Past emails</h2><ul className="mt-2 space-y-2">{camps.map((c) => <li key={c.id} className="glass flex justify-between gap-3 rounded-2xl px-4 py-2.5 text-sm"><span className="truncate">{c.subject}</span><span className="shrink-0 text-ink-500">{c.sent_count} sent · {dateFmt(c.created_at)}</span></li>)}</ul></section>}
      <section className="mt-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display font-semibold">List</h2><div className="flex gap-2"><input className="field !w-52 !py-2" placeholder="Search email" aria-label="Search subscribers" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn btn-ghost btn-sm" onClick={csv}><Download size={14} /> CSV</button></div></div>
        <div className="mt-3 max-h-96 space-y-1.5 overflow-y-auto">{list.slice(0, 300).map((s) => <div key={s.id} className="glass flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm"><span className="truncate">{s.email}</span><span className="flex shrink-0 items-center gap-3 text-xs text-ink-500"><span className={`chip ${s.is_subscribed ? 'bg-emerald-100 text-emerald-700' : 'bg-ink/10'}`}>{s.is_subscribed ? 'subscribed' : s.unsubscribed_at ? 'unsubscribed' : 'pending'}</span>{dateFmt(s.created_at)}
          <button className="font-semibold text-brand-600" onClick={async () => { if (confirm(`Delete ${s.email}?`)) { await supabase.from('subscribers').delete().eq('id', s.id); load(); } }}>Delete</button></span></div>)}{list.length === 0 && <p className="text-sm text-ink-500">No subscribers yet.</p>}</div></section>
    </div>
  );
}
