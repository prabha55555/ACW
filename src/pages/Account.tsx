import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHero } from '../components/ui';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

export default function Account() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { setName(profile?.full_name ?? ''); setPhone(profile?.phone ?? ''); }, [profile]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('profiles').update({ full_name: name.trim().slice(0, 120), phone: phone.trim().slice(0, 20) }).eq('id', user!.id);
    setMsg(error ? 'Could not save. Please try again.' : 'Profile saved ✓'); if (!error) refreshProfile();
  };
  return (
    <>
      <PageHero eyebrow="Account" title="My account" />
      <div className="container-x grid gap-6 pb-8 md:grid-cols-2">
        <form onSubmit={save} className="glass space-y-4 rounded-3xl p-6">
          <div><label className="label" htmlFor="acc-email">Email</label><input id="acc-email" className="field opacity-70" disabled value={user?.email ?? ''} /></div>
          <div><label className="label" htmlFor="n">Full name</label><input id="n" className="field" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label" htmlFor="p">Phone</label><input id="p" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <button className="btn btn-primary">Save changes</button>
          <p role="status" className="text-sm text-brand-600">{msg}</p>
        </form>
        <div className="glass h-fit space-y-3 rounded-3xl p-6">
          <Link to="/orders" className="btn btn-ghost w-full">Orders & tracking</Link>
          <Link to="/reset-password" className="btn btn-ghost w-full">Change password</Link>
          <button onClick={() => signOut()} className="btn btn-dark w-full">Sign out</button>
        </div>
      </div>
    </>
  );
}
