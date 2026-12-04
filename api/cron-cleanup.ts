// Vercel entry for server/cron-cleanup.ts (see server/adapter.ts).
import { toVercel } from '../server/adapter.js';
import { handler } from '../server/cron-cleanup.js';

// Read the body raw (not parsed by the platform).
export const config = { api: { bodyParser: false } };

export default toVercel(handler);
