import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Puts the live site's address into the static social-share tags of index.html. Crawlers that do not run JavaScript
 * (WhatsApp, Facebook, Google) read only that file. With VITE_SITE_URL unset the tags stay relative, as before.
 */
function siteOrigin(siteUrl: string): Plugin {
  const origin = siteUrl.replace(/\/$/, '');
  return {
    name: 'aureson-site-origin',
    transformIndexHtml: (html) => html.replace(/__SITE_ORIGIN__/g, origin),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), siteOrigin(env.VITE_SITE_URL || '')],
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
            supabase: ['@supabase/supabase-js'],
          },
        },
      },
    },
  };
});
