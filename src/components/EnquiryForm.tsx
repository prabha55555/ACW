import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { callFunction } from '../lib/api';
import { useSite } from '../lib/content';

type Kind = 'custom' | 'bulk' | 'contact';
const METHODS = ['Screen printing', 'DTF / digital printing', 'Sublimation', 'Embroidery', 'Heat transfer', 'Other / not sure'];
const PRODUCTS = ['Comfort tee', 'Tank top', 'Stringer', 'Vest / sleeveless', 'Hybrid shorts', 'Gym shorts', 'Round neck T-shirt', 'Polo T-shirt', 'Dry-fit polo', 'Oversize T-shirt', 'Active T-shirt', 'Hoodie', 'Track pants', 'Shorts', 'Jacket'];
const FABRICS = ['Cotton', 'Polyester', 'Dry-fit', 'Blended', 'Not sure'];
const PLACEMENTS = ['Front chest', 'Front centre', 'Back', 'Sleeve', 'Multiple'];
const MAX_FILE = 5 * 1024 * 1024;   // must match the enquiry-uploads bucket limit (migration 010)
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];   // SVG is refused: it can carry scripts

export interface EnquiryExtra { details?: Record<string, string>; message?: string }
export interface EnquiryDefaults { quantity?: number; product?: string; fabric?: string; gsm?: number }
export default function EnquiryForm({ kind, title, extra, defaults }: { kind: Kind; title: string; extra?: EnquiryExtra; defaults?: EnquiryDefaults }) {
  const site = useSite();
  const [chan, setChan] = useState<'both' | 'whatsapp' | 'email'>('both');
  const [sent, setSent] = useState<{ wa: boolean; email: boolean }>({ wa: false, email: false });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr('');
    const fd = new FormData(e.currentTarget);
    if (fd.get('website')) return; // honeypot
    const g = (k: string) => String(fd.get(k) ?? '').trim();
    setBusy(true);
    try {
      const paths: string[] = [];
      for (const f of files) {
        const ext = (f.name.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5);
        const path = `incoming/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from('enquiry-uploads').upload(path, f, { contentType: f.type, upsert: false });
        if (error) throw new Error('Upload failed. Use JPG, PNG, WebP or PDF under 5 MB.');
        paths.push(path);
      }
      const details: Record<string, string> = {};
      for (const k of ['product', 'fabric', 'gsm', 'color', 'sizes', 'method', 'placement', 'deadline', 'customer_type']) if (g(k)) details[k] = g(k);
      Object.assign(details, extra?.details ?? {});
      const channels = chan === 'both' ? ['whatsapp', 'email'] : [chan];
      if (channels.includes('email') && !g('email') && kind === 'contact') { /* sales still gets the email; customer gets no acknowledgement */ }
      const row = {
        type: kind, name: g('name'), phone: g('phone'), email: g('email') || null, company: g('company') || null,
        quantity: g('quantity') ? Number(g('quantity')) : null, message: [extra?.message, g('message')].filter(Boolean).join('\n\n') || null, details, file_paths: paths,
      };
      // Saved by a server function (rate-limited) which also emails sales@ via Resend when the email channel is chosen.
      await callFunction('submit-enquiry', { ...row, channels, website: '' });
      const summary = [`Hi Aureson, I submitted a ${kind} enquiry on the website.`, `Name: ${row.name}`, `Phone: ${row.phone}`, row.quantity ? `Qty: ${row.quantity}` : '', details.product ? `Product: ${details.product}` : '', details.sizes ? `Sizes: ${details.sizes}` : '', row.message ? `Note: ${row.message.slice(0, 300)}` : ''].filter(Boolean).join('\n');
      const wa = channels.includes('whatsapp');
      setSent({ wa, email: channels.includes('email') });
      setDone(site.wa(summary));
      if (wa) window.open(site.wa(summary), '_blank', 'noopener');
    } catch (ex) { setErr((ex as Error).message); } finally { setBusy(false); }
  };

  const onFiles = (list: FileList | null) => {
    const arr = Array.from(list ?? []).slice(0, 5);
    const bad = arr.find((f) => f.size > MAX_FILE || !OK_TYPES.includes(f.type));
    if (bad) { setErr(`"${bad.name}" is not allowed. Use JPG, PNG, WebP or PDF under 5 MB.`); return; }
    setErr(''); setFiles(arr);
  };
  const showProduct = kind !== 'contact';

  return (
    <AnimatePresence mode="wait">
      {done ? (
        <motion.div key="done" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-3xl p-10 text-center">
          <h2 className="font-display text-2xl font-bold">Thank you — enquiry received</h2>
          <p className="mx-auto mt-3 max-w-md text-ink-500">{sent.email && 'Your details have been emailed to our sales team. '}{sent.wa ? 'If WhatsApp did not open, tap the button below to send us the details so we can confirm design, preview and quantity quickly.' : 'We will reply by phone or email shortly.'}</p>
          {sent.wa && <a href={done} target="_blank" rel="noreferrer" className="btn btn-primary mt-6">Continue on WhatsApp</a>}
        </motion.div>
      ) : (
        <motion.form key="form" onSubmit={submit} exit={{ opacity: 0 }} className="glass grid gap-4 rounded-3xl p-6 sm:grid-cols-2 sm:p-8" aria-label={title}>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <div><label className="label" htmlFor="e-name">Name *</label><input id="e-name" name="name" required minLength={2} maxLength={120} className="field" autoComplete="name" /></div>
          <div><label className="label" htmlFor="e-phone">Phone / WhatsApp *</label><input id="e-phone" name="phone" required minLength={7} maxLength={20} inputMode="tel" className="field" autoComplete="tel" /></div>
          <div><label className="label" htmlFor="e-email">Email</label><input id="e-email" name="email" type="email" maxLength={160} className="field" autoComplete="email" /></div>
          {kind !== 'contact' && <div><label className="label" htmlFor="e-co">Company / school / team</label><input id="e-co" name="company" maxLength={160} className="field" /></div>}
          {kind !== 'contact' && (<>
            <div><label className="label" htmlFor="e-type">You are a</label><select id="e-type" name="customer_type" className="field"><option>Individual</option><option>Company</option><option>School / college</option><option>Sports team</option><option>Reseller</option></select></div>
            <div><label className="label" htmlFor="e-qty">Quantity (min. 30 pcs for bulk) *</label><input id="e-qty" name="quantity" type="number" min={1} max={1000000} required className="field" defaultValue={defaults?.quantity} /></div>
          </>)}
          {showProduct && (<>
            <div><label className="label" htmlFor="e-prod">Product</label><select id="e-prod" name="product" className="field" defaultValue={defaults?.product}>{(defaults?.product && !PRODUCTS.includes(defaults.product) ? [defaults.product, ...PRODUCTS] : PRODUCTS).map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label className="label" htmlFor="e-fab">Fabric</label><select id="e-fab" name="fabric" className="field" defaultValue={defaults?.fabric}>{FABRICS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label className="label" htmlFor="e-gsm">GSM (140–400)</label><input id="e-gsm" name="gsm" type="number" min={140} max={400} className="field" defaultValue={defaults?.gsm} placeholder="e.g. 180" /></div>
            <div><label className="label" htmlFor="e-col">Colour(s)</label><input id="e-col" name="color" maxLength={120} className="field" placeholder="e.g. Navy, White" /></div>
            <div><label className="label" htmlFor="e-sz">Size split</label><input id="e-sz" name="sizes" maxLength={200} className="field" placeholder="e.g. S10, M20, L20, XL10" /></div>
            <div><label className="label" htmlFor="e-m">Customisation method</label><select id="e-m" name="method" className="field">{METHODS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label className="label" htmlFor="e-pl">Design placement</label><select id="e-pl" name="placement" className="field">{PLACEMENTS.map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label className="label" htmlFor="e-dl">Needed by</label><input id="e-dl" name="deadline" type="date" className="field" /></div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="e-f">Upload logo / design (optional, up to 5 files)</label>
              <input id="e-f" type="file" multiple accept={OK_TYPES.join(',')} onChange={(e) => onFiles(e.target.files)} className="field file:mr-3 file:rounded-full file:border-0 file:bg-brand-500 file:px-4 file:py-1.5 file:text-xs file:font-semibold file:text-white" />
              {files.length > 0 && <p className="mt-1 text-xs text-ink-500">{files.map((f) => f.name).join(', ')}</p>}
            </div>
          </>)}
          <div className="sm:col-span-2"><label className="label" htmlFor="e-msg">{kind === 'contact' ? 'Message *' : 'Names, numbers & other notes'}</label><textarea id="e-msg" name="message" rows={4} maxLength={4000} required={kind === 'contact'} className="field" /></div>
          {kind !== 'contact' && <p className="text-xs text-ink-500 sm:col-span-2">Process: quotation on WhatsApp → design preview/sample approval → 50% advance → production. Custom orders cannot be cancelled once production starts. Small orders ship in about a week.</p>}
          {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{err}</p>}
          <fieldset className="sm:col-span-2"><legend className="label">Send my enquiry via</legend>
            <div className="flex flex-wrap gap-2">{([['both', 'WhatsApp + Email'], ['whatsapp', 'WhatsApp only'], ['email', 'Email only']] as const).map(([v, l]) => <label key={v} className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition ${chan === v ? 'border-ink bg-ink text-white' : 'border-ink/10 bg-cement-100 hover:border-ink'}`}><input type="radio" name="chan" className="sr-only" checked={chan === v} onChange={() => setChan(v)} />{l}</label>)}</div>
            {chan !== 'whatsapp' && <p className="mt-1 text-xs text-ink-500">Add your email above to get a confirmation copy.</p>}</fieldset>
          <div className="sm:col-span-2"><button disabled={busy} className="btn btn-primary">{busy ? 'Sending…' : 'Send enquiry'}</button></div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
