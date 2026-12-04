import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { FIELDS, parseJsonList, type Field } from '../../lib/contentRegistry';
import { useContentReload } from '../../lib/content';
import { MediaField, Saved } from './AdminKit';

type Pair = { q: string; a: string }; type Step = { title: string; text: string };

export default function AdminContent() {
  const reload = useContentReload();
  const [vals, setVals] = useState<Record<string, string>>({}); const [saved, setSaved] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState(''); const [group, setGroup] = useState(FIELDS[0].group);
  const groups = useMemo(() => [...new Set(FIELDS.map((f) => f.group))], []);
  useEffect(() => { supabase.from('site_content').select('key,value').then(({ data }) => { const m = Object.fromEntries((data ?? []).map((r) => [r.key as string, r.value as string])); setSaved(m); setVals(m); }); }, []);
  const get = (f: Field) => (vals[f.key] !== undefined && vals[f.key] !== '' ? vals[f.key] : f.default);
  const set = (k: string, v: string) => setVals((x) => ({ ...x, [k]: v }));
  const save = async (f: Field) => {
    setMsg('');
    const { error } = await supabase.from('site_content').upsert({ key: f.key, value: vals[f.key] ?? '' });
    if (error) { setMsg('Save failed: ' + error.message); return; }
    setSaved((s) => ({ ...s, [f.key]: vals[f.key] ?? '' })); await reload(); setMsg('Saved ✓ — live on the site');
  };
  const reset = async (f: Field) => {
    await supabase.from('site_content').delete().eq('key', f.key);
    setVals((x) => { const n = { ...x }; delete n[f.key]; return n; }); setSaved((x) => { const n = { ...x }; delete n[f.key]; return n; }); await reload(); setMsg('Reset to default ✓');
  };
  const dirty = (f: Field) => (vals[f.key] ?? '') !== (saved[f.key] ?? '');

  const input = (f: Field) => {
    if (f.type === 'image') return <MediaField label={f.label} value={get(f)} onChange={(v) => set(f.key, v)} hint={f.hint} />;
    if (f.type === 'faq') {
      const list = parseJsonList<Pair>(get(f), f.default); const up = (l: Pair[]) => set(f.key, JSON.stringify(l));
      return <div><label className="label">{f.label}</label><div className="space-y-3">{list.map((x, i) => <div key={i} className="glass space-y-2 rounded-2xl p-3"><input className="field !py-2" aria-label="Question" placeholder="Question" value={x.q} onChange={(e) => up(list.map((y, n) => n === i ? { ...y, q: e.target.value } : y))} /><textarea className="field !py-2" rows={2} aria-label="Answer" placeholder="Answer" value={x.a} onChange={(e) => up(list.map((y, n) => n === i ? { ...y, a: e.target.value } : y))} /><button type="button" className="text-xs font-semibold text-brand-600" onClick={() => up(list.filter((_, n) => n !== i))}><Trash2 size={12} className="mr-1 inline" />Remove</button></div>)}</div><button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => up([...list, { q: '', a: '' }])}><Plus size={14} /> Add question</button></div>;
    }
    if (f.type === 'insta') {
      type Post = { image: string; video?: string; link: string };
      const list = parseJsonList<Post>(get(f), f.default); const up = (l: Post[]) => set(f.key, JSON.stringify(l));
      return <div><label className="label">{f.label}</label>{f.hint && <p className="mb-2 text-xs text-ink-500">{f.hint}</p>}<div className="space-y-3">{list.map((x, i) => <div key={i} className="glass space-y-2 rounded-2xl p-3"><MediaField label={`Post ${i + 1} image`} value={x.image} onChange={(v) => up(list.map((y, n) => n === i ? { ...y, image: v } : y))} /><MediaField label={`Post ${i + 1} video (optional, plays muted on the tile)`} accept="video/mp4,video/webm" value={x.video ?? ''} onChange={(v) => up(list.map((y, n) => n === i ? { ...y, video: v } : y))} /><input className="field !py-2" aria-label="Post link" placeholder="https://www.instagram.com/p/… (empty = opens your Instagram page)" value={x.link} onChange={(e) => up(list.map((y, n) => n === i ? { ...y, link: e.target.value } : y))} /><button type="button" className="text-xs font-semibold text-brand-600" onClick={() => up(list.filter((_, n) => n !== i))}><Trash2 size={12} className="mr-1 inline" />Remove</button></div>)}</div>{list.length < 8 && <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => up([...list, { image: '', video: '', link: '' }])}><Plus size={14} /> Add post</button>}</div>;
    }
    if (f.type === 'steps') {
      const list = parseJsonList<Step>(get(f), f.default); const up = (l: Step[]) => set(f.key, JSON.stringify(l));
      return <div><label className="label">{f.label}</label><div className="space-y-3">{list.map((x, i) => <div key={i} className="glass space-y-2 rounded-2xl p-3"><input className="field !py-2" aria-label="Step title" placeholder="Title" value={x.title} onChange={(e) => up(list.map((y, n) => n === i ? { ...y, title: e.target.value } : y))} /><textarea className="field !py-2" rows={2} aria-label="Step text" placeholder="Text" value={x.text} onChange={(e) => up(list.map((y, n) => n === i ? { ...y, text: e.target.value } : y))} /><button type="button" className="text-xs font-semibold text-brand-600" onClick={() => up(list.filter((_, n) => n !== i))}><Trash2 size={12} className="mr-1 inline" />Remove</button></div>)}</div><button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => up([...list, { title: '', text: '' }])}><Plus size={14} /> Add step</button></div>;
    }
    if (f.type === 'textarea') return <div><label className="label" htmlFor={f.key}>{f.label}</label><textarea id={f.key} rows={f.key.startsWith('policy_') ? 12 : 4} className="field" value={get(f)} onChange={(e) => set(f.key, e.target.value)} />{f.hint && <p className="mt-1 text-xs text-ink-500">{f.hint}</p>}</div>;
    return <div><label className="label" htmlFor={f.key}>{f.label}</label><input id={f.key} className="field" value={get(f)} onChange={(e) => set(f.key, e.target.value)} /></div>;
  };

  return (
    <div>
      <h1 className="h-display text-3xl">Site content</h1>
      <p className="text-sm text-ink-500">Edit any text or image on the website. Each block saves on its own and goes live immediately. “Reset” returns it to the original wording.</p>
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">{groups.map((g) => <button key={g} onClick={() => setGroup(g)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${g === group ? 'btn-dark' : 'glass'}`}>{g}</button>)}</div>
      <div className="mt-3 h-5"><Saved msg={msg} /></div>
      <div className="mt-2 space-y-5">{FIELDS.filter((f) => f.group === group).map((f) => (
        <div key={f.key} className="glass rounded-2xl p-4 sm:p-5">{input(f)}
          <div className="mt-3 flex gap-2"><button className="btn btn-primary btn-sm" disabled={!dirty(f)} onClick={() => save(f)}>Save</button><button className="btn btn-ghost btn-sm" onClick={() => reset(f)}>Reset to default</button>{dirty(f) && <span className="self-center text-xs text-amber-600">Unsaved changes</span>}</div></div>))}</div>
    </div>
  );
}
