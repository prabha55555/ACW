import { useState } from 'react';
import { Upload } from 'lucide-react';
import { uploadPublic } from '../../lib/upload';

/** Image / video picker: upload to the public site-media bucket or paste a URL. */
export function MediaField({ label, value, onChange, accept = 'image/*', hint }: { label: string; value: string; onChange: (url: string) => void; accept?: string; hint?: string }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const isVideo = accept.includes('video');
  const pick = async (f?: File) => {
    if (!f) return; setBusy(true); setErr('');
    try { onChange(await uploadPublic('site-media', f)); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        {value && (isVideo ? <video src={value} className="h-16 rounded-lg" muted /> : <img src={value} alt="" className="h-16 max-w-40 rounded-lg bg-cement-100 object-contain" />)}
        <label className="btn btn-ghost btn-sm cursor-pointer"><Upload size={14} /> {busy ? 'Uploading…' : 'Upload'}<input type="file" accept={accept} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {value && <button type="button" className="text-xs font-semibold text-brand-600" onClick={() => onChange('')}>Remove</button>}
      </div>
      <input className="field mt-2 !py-2 text-xs" placeholder="…or paste a URL" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} URL`} />
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
      {err && <p role="alert" className="mt-1 text-xs text-red-600">{err}</p>}
    </div>
  );
}
export const Saved = ({ msg }: { msg: string }) => <span role="status" className="text-sm font-medium text-brand-600">{msg}</span>;
