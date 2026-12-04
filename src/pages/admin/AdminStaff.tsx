import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import type { Profile } from '../../lib/types';

export default function AdminStaff() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Profile[]>([]); const [q, setQ] = useState(''); const [msg, setMsg] = useState('');
  const load = () => supabase.from('profiles').select('id,email,full_name,phone,role').order('role').limit(500).then(({ data }) => setRows((data ?? []) as Profile[]));
  useEffect(() => { load(); }, []);
  const setRole = async (p: Profile, role: 'admin' | 'customer') => {
    if (!confirm(`${role === 'admin' ? 'Give admin access to' : 'Remove admin access from'} ${p.email}?`)) return;
    const { error } = await supabase.from('profiles').update({ role }).eq('id', p.id);
    setMsg(error ? 'Could not change role: ' + error.message : 'Role updated ✓'); load();
  };
  const list = rows.filter((r) => !q || `${r.email} ${r.full_name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div><h1 className="h-display text-3xl">Staff & customers</h1>
      <p className="text-sm text-ink-500">Admins can edit everything. Ask the person to sign up first, then promote them here.</p>
      <div className="mt-4 flex items-center gap-3"><input className="field max-w-sm" placeholder="Search by email or name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /><span role="status" className="text-sm text-brand-600">{msg}</span></div>
      <div className="mt-5 space-y-2">{list.map((p) => (
        <div key={p.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
          <div><p className="font-semibold">{p.full_name || '—'}</p><p className="text-sm text-ink-500">{p.email}</p></div>
          <div className="flex items-center gap-3"><span className={`chip ${p.role === 'admin' ? 'btn-primary !text-white' : 'bg-ink/10'}`}>{p.role}</span>
            {p.id !== user?.id && (p.role === 'admin' ? <button className="btn btn-ghost btn-sm" onClick={() => setRole(p, 'customer')}>Remove admin</button> : <button className="btn btn-dark btn-sm" onClick={() => setRole(p, 'admin')}>Make admin</button>)}</div>
        </div>))}</div>
    </div>
  );
}
