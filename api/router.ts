// The one Vercel function behind every /api/<name> URL (see server/routes.ts and the rewrites in vercel.json).
import type { IncomingMessage, ServerResponse } from 'node:http';
import { toVercel } from '../server/adapter.js';
import { ROUTES } from '../server/routes.js';

// Read the body raw (not parsed by the platform): the Razorpay webhook signature is checked against the exact bytes.
export const config = { api: { bodyParser: false } };

const served = new Map(Object.entries(ROUTES).map(([name, handler]) => [name, toVercel(handler)]));

export default async function router(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url || '/', 'https://functions.local');
  const name = (url.searchParams.get('route') || url.pathname.replace(/^\/api\//, '')).replace(/^\/+|\/+$/g, '');
  const serve = served.get(name);
  if (!serve) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }
  // hand the handler the URL the visitor asked for: /api/<name> with their own query string
  url.searchParams.delete('route');
  req.url = `/api/${name}${url.search}`;
  return serve(req, res);
}
