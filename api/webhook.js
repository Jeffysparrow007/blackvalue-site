// POST /api/webhook  (Stripe event: checkout.session.completed). Backup for customers who close the tab early.
import { stripe, markPending } from './_lib.js';
export const config = { api: { bodyParser: false } };
export default async function handler(req, res) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) { res.statusCode = 404; return res.end(); }
  const chunks = []; for await (const c of req) chunks.push(c);
  let ev;
  try { ev = stripe().webhooks.constructEvent(Buffer.concat(chunks), req.headers['stripe-signature'], secret); }
  catch { res.statusCode = 400; return res.end('bad signature'); }
  try { if (ev.type === 'checkout.session.completed') await markPending(ev.data.object.id); }
  catch (e) { console.error(e); res.statusCode = 500; return res.end(); }
  res.statusCode = 200; res.end('ok');
}
