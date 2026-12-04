import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Enquiry } from '../../lib/types';
import { dateFmt } from '../../lib/format';

const ST = ['new', 'contacted', 'quoted', 'won', 'lost'] as const;

export default function AdminEnquiries() {
  const [rows, setRows] = useState<Enquiry[] | null>(null); const [type, setType] = useState('all'); const [open, setOpen] = useState<string | null>(null);
  const load = () => supabase.from('enquiries').select('*').order('created_at', { ascending: false }).limit(300).then(({ data }) => setRows((data ?? []) as Enquiry[]));
  useEffect(() => { load(); }, []);
  const patch = async (id: string, p: Partial<Enquiry>) => { await supabase.from('enquiries').update(p).eq('id', id); load(); };
  const file = async (path: string) => { const { data } = await supabase.storage.from('enquiry-uploads').createSignedUrl(path, 300); if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener'); };
  const list = (rows ?? []).filter((r) => type === 'all' || r.type === type);
  return (
    <div><h1 className="h-display text-3xl">Enquiries</h1>
      <select className="field mt-4 w-52" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type"><option value="all">All types</option><option value="custom">Custom</option><option value="bulk">Bulk</option><option value="contact">Contact</option></select>
      <div className="mt-5 space-y-3">{!rows && <div className="skeleton h-24" />}
        {list.map((r) => (
          <div key={r.id} className="glass rounded-2xl p-4">
            <button className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
              <span><strong>{r.name}</strong> <span className="text-sm text-ink-500">· {r.type} · {dateFmt(r.created_at)}{r.quantity ? ` · ${r.quantity} pcs` : ''}</span></span><span className="chip bg-cement-100">{r.status}</span></button>
            {open === r.id && <div className="mt-4 grid gap-4 border-t border-ink/10 pt-4 md:grid-cols-2">
              <div className="text-sm text-ink-600"><p>📞 <a className="font-semibold text-brand-600" href={`https://wa.me/${r.phone.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`} target="_blank" rel="noreferrer">{r.phone}</a>{r.email && <> · ✉ <a className="font-semibold text-brand-600" href={`mailto:${r.email}?subject=${encodeURIComponent('Your Aureson Apparels enquiry')}`}>{r.email}</a></>}</p>{r.company && <p>{r.company}</p>}
                <dl className="mt-2 grid grid-cols-2 gap-1">{Object.entries(r.details).map(([k, v]) => <div key={k}><dt className="text-xs uppercase text-ink-400">{k}</dt><dd>{String(v)}</dd></div>)}</dl>
                {r.message && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-cement-50/70 p-3">{r.message}</p>}
                {r.file_paths.map((p, i) => <button key={p} className="btn btn-ghost btn-sm mr-2 mt-3" onClick={() => file(p)}>Open file {i + 1}</button>)}</div>
              <div className="space-y-3"><div><label className="label" htmlFor="adminenquiries-f1">Status</label><select id="adminenquiries-f1" className="field" value={r.status} onChange={(e) => patch(r.id, { status: e.target.value as Enquiry['status'] })}>{ST.map((s) => <option key={s}>{s}</option>)}</select></div>
                <div><label className="label" htmlFor="adminenquiries-f2">Internal note</label><textarea id="adminenquiries-f2" className="field" rows={3} defaultValue={r.admin_note ?? ''} onBlur={(e) => e.target.value !== (r.admin_note ?? '') && patch(r.id, { admin_note: e.target.value || null })} /></div></div>
            </div>}
          </div>))}
        {rows && list.length === 0 && <p className="py-10 text-center text-ink-500">No enquiries.</p>}</div>
    </div>
  );
}
