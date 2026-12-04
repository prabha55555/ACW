// Vercel entry for server/send-newsletter.ts (see server/adapter.ts).
import { toVercel } from '../server/adapter.js';
import { handler } from '../server/send-newsletter.js';

// Read the body raw (not parsed by the platform).
export const config = { api: { bodyParser: false } };

export default toVercel(handler);
