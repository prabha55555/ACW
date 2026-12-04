// Vercel entry for server/refund-order.ts (see server/adapter.ts).
import { toVercel } from '../server/adapter.js';
import { handler } from '../server/refund-order.js';

// Read the body raw (not parsed by the platform).
export const config = { api: { bodyParser: false } };

export default toVercel(handler);
