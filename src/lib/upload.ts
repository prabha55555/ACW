import { supabase } from './supabase';

/** Uploads to a PUBLIC storage bucket (admin only, enforced by storage policies) and returns the public URL. */
export async function uploadPublic(bucket: 'product-images' | 'review-media' | 'site-media' | 'product-media', file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 5).toLowerCase();
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
