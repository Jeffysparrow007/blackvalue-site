// GET /api/booked?session_id=...  (Stripe sends the customer here after the card step)
import { markPending } from './_lib.js';
export default async function handler(req, res) {
  const id = new URL(req.url, 'http://x').searchParams.get('session_id') || '';
  try { if (/^cs_/.test(id)) await markPending(id); } catch (e) { console.error(e); }
  res.statusCode = 303; res.setHeader('Location', '/thanks.html'); res.end();
}
