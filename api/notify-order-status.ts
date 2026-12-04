// Vercel entry for server/notify-order-status.ts (see server/adapter.ts).
import { toVercel } from '../server/adapter.js';
import { handler } from '../server/notify-order-status.js';

// Read the body raw (not parsed by the platform).
export const config = { api: { bodyParser: false } };

export default toVercel(handler);
