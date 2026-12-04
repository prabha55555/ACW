import { useEffect, useState } from 'react';
import { callFunction } from '../../lib/api';

type Check = { label: string; ok: boolean; detail?: string };
interface Report {
  ok: boolean; time: string; ready: Record<string, boolean>;
  admin?: {
    findings: { level: 'ok' | 'warn' | 'error'; name: string; message: string }[];
    variables: { name: string; group: string; need: 'required' | 'recommended' | 'optional'; where: 'server' | 'browser'; set: boolean }[];
    database: Check[]; deep: Check[] | null;
  };
}

const chip = (ok: boolean | 'warn') => `chip ${ok === true ? 'bg-emerald-100 text-emerald-700' : ok === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-brand-500 text-white'}`;

function CheckList({ title, items }: { title: string; items: Check[] }) {
  return (
    <section className="glass rounded-2xl p-5"><h2 className="font-display font-semibold">{title}</h2>
      <ul className="mt-3 divide-y divide-ink/5 text-sm">{items.map((c) => (
        <li key={c.label} className="flex flex-wrap items-start justify-between gap-2 py-2"><span>{c.label}{c.detail && <span className="mt-0.5 block text-xs text-ink-500">{c.detail}</span>}</span><span className={chip(c.ok)}>{c.ok ? 'OK' : 'Fix'}</span></li>))}</ul>
    </section>
  );
}

/** Admin-only checklist: are the environment variables, database migrations, storage and payment/email keys set up? */
export default function AdminStatus() {
  const [rep, setRep] = useState<Report | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const run = async (deep: boolean) => {
    setBusy(true); setErr('');
    try { setRep(await callFunction<Report>('health', { deep })); }
    catch (ex) { setErr((ex as Error).message); }
    finally { setBusy(false); }
  };
  useEffect(() => { void run(false); }, []);

  const a = rep?.admin;
  const errors = a?.findings.filter((f) => f.level === 'error').length ?? 0;
  return (
    <div className="max-w-3xl space-y-6">
      <div><h1 className="h-display text-3xl">System status</h1>
        <p className="mt-1 text-sm text-ink-500">Checks that the database, storage and your payment and email accounts are connected. Secret values are never shown, only whether each one is set.</p></div>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(false)}>{busy ? 'Checking…' : 'Run check'}</button>
        <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run(true)}>Also test Razorpay and email keys</button>
        {rep && <span className={chip(rep.ok)}>{rep.ok ? 'Ready to take orders' : 'Not ready yet'}</span>}
        {err && <span role="alert" className="text-sm text-brand-600">{err}</span>}
      </div>
      {rep && !a && <p className="glass rounded-2xl p-5 text-sm">Only the summary is available (the server could not confirm your admin sign-in, or Supabase is not configured on the server yet).</p>}
      {rep && <section className="glass rounded-2xl p-5"><h2 className="font-display font-semibold">Connections</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">{Object.entries(rep.ready).map(([k, v]) => <span key={k} className={chip(v)}>{k}: {v ? 'configured' : 'not set'}</span>)}</div></section>}
      {a && <>
        {a.deep && <CheckList title="Live credential tests" items={a.deep} />}
        <CheckList title="Database, storage and schedule" items={a.database} />
        <section className="glass rounded-2xl p-5"><h2 className="font-display font-semibold">Environment {errors ? <span className={`${chip(false)} ml-2`}>{errors} to fix</span> : <span className={`${chip(true)} ml-2`}>no blockers</span>}</h2>
          <ul className="mt-3 divide-y divide-ink/5 text-sm">{a.findings.map((f, i) => <li key={f.name + i} className="flex flex-wrap items-start justify-between gap-2 py-2"><span><strong>{f.name}</strong><span className="block text-xs text-ink-500">{f.message}</span></span><span className={chip(f.level === 'ok' ? true : f.level === 'warn' ? 'warn' : false)}>{f.level === 'ok' ? 'OK' : f.level === 'warn' ? 'Check' : 'Fix'}</span></li>)}</ul></section>
        <section className="glass rounded-2xl p-5"><h2 className="font-display font-semibold">All variables</h2>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-xs text-ink-500"><tr><th className="py-1 pr-3">Name</th><th className="pr-3">Used by</th><th className="pr-3">Need</th><th>Set</th></tr></thead>
            <tbody>{a.variables.map((v) => <tr key={v.name} className="border-t border-ink/5"><td className="py-1.5 pr-3 font-mono text-xs">{v.name}</td><td className="pr-3">{v.where === 'server' ? 'Server' : 'Browser build'}</td><td className="pr-3">{v.need}</td><td><span className={chip(v.set ? true : v.need === 'required' ? false : 'warn')}>{v.set ? 'Yes' : 'No'}</span></td></tr>)}</tbody></table></div>
          <p className="mt-3 text-xs text-ink-500">Variables starting with VITE_ are read when the site is built. After changing one in Vercel, redeploy.</p></section>
      </>}
    </div>
  );
}
