// Shared helpers for the BlackValue booking API.
// A booking is stored as a Stripe Customer whose metadata holds the booking.
// States: checkout (paying now) -> pending (card held/saved, waiting for Jeph)
//         -> approved (charged) | declined | expired (hold released automatically) | abandoned
import Stripe from 'stripe';
import { sendMail, sendSms, sendPush } from './_mail.js';

export const RATE = 300;          // US dollars per day
export const MIN_DAYS = 3;
export const CLEANING_FEE = 25;   // US dollars, charged only if the van comes back dirty
export const HOLD_WINDOW_DAYS = 5; // card holds last ~7 days, so only hold when pick-up is close
export const TRIPS = ['Airport run', 'Wedding or event', 'Church group', 'Sports team', 'Corporate travel', 'Family vacation', 'Other'];
export const PAX = ['1 to 6', '7 to 12', '13 to 15'];
export const CITIES = ['Jacksonville', 'Tampa', 'Orlando', 'Daytona', 'Gainesville'];
export const TZ = 'America/New_York';

export function stripe() {
  if (globalThis.__BV_STRIPE__) return globalThis.__BV_STRIPE__; // test hook
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY is not set');
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

export function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function diffDays(a, b) {
  return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
}
const isoRe = /^\d{4}-\d{2}-\d{2}$/;

export function validate(b) {
  const s = k => String(b?.[k] ?? '').trim().slice(0, 200);
  const v = { name: s('name'), phone: s('phone'), email: s('email'), pickup: s('pickup'), ret: s('return'), city: s('city'), trip: TRIPS.includes(s('trip')) ? s('trip') : 'Other', pax: s('pax') };
  if (v.name.length < 2) return { error: "Enter the driver's full name." };
  if (v.phone.replace(/\D/g, '').length < 10) return { error: 'Enter a phone number we can call.' };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return { error: 'Enter a valid email.' };
  if (!isoRe.test(v.pickup) || !isoRe.test(v.ret)) return { error: 'Choose your dates.' };
  if (v.pickup < addDays(today(), 1)) return { error: 'Book at least 1 day ahead. The earliest pick-up is tomorrow.' };
  const days = diffDays(v.pickup, v.ret);
  if (days < 1) return { error: 'Return must be after pick-up.' };
  if (days < MIN_DAYS) return { error: 'The minimum rental is 3 days ($900).' };
  if (!PAX.includes(v.pax)) return { error: 'Choose how many passengers.' };
  if (!CITIES.includes(v.city)) return { error: 'Choose a pick-up city.' };
  return { ...v, days, amount: days * RATE };
}

// Inclusive overlap: the return day still blocks a pick-up that same day.
export function overlaps(p1, r1, p2, r2) { return p1 <= r2 && p2 <= r1; }

export async function findBookings(states) {
  const q = states.map(st => `metadata['bv_state']:'${st}'`).join(' OR ');
  const out = [];
  let page;
  do {
    const r = await stripe().customers.search({ query: q, limit: 100, page });
    out.push(...r.data); page = r.has_more ? r.next_page : null;
  } while (page);
  return out;
}

export function toBooking(c) {
  const m = c.metadata || {};
  return {
    id: c.id, name: c.name, email: c.email, phone: c.phone,
    pickup: m.bv_pickup, ret: m.bv_return, city: m.bv_city, trip: m.bv_trip || '', pax: m.bv_pax || '',
    days: +m.bv_days, amount: +m.bv_amount, state: m.bv_state,
    mode: m.bv_mode, pi: m.bv_pi || null, pm: m.bv_pm || null,
    created: c.created, note: m.bv_note || '', cleaning: m.bv_clean || '',
    spot: m.bv_spot || '', time: m.bv_time || '', rtime: m.bv_rtime || '', msg: m.bv_msg || ''
  };
}

export async function setState(id, state, extra = {}) {
  return stripe().customers.update(id, { metadata: { bv_state: state, ...extra } });
}

// Called from the success redirect and from the webhook. Safe to call twice.
export async function markPending(sessionId) {
  const st = stripe();
  const s = await st.checkout.sessions.retrieve(sessionId, { expand: ['setup_intent', 'payment_intent'] });
  if (s.status !== 'complete' || !s.customer) return null;
  const c = await st.customers.retrieve(s.customer);
  if (c.metadata?.bv_state !== 'checkout') return c;
  if (s.mode === 'payment') {
    const pi = s.payment_intent;
    if (!pi || pi.status !== 'requires_capture') return c;
    return notifyPending(await setState(c.id, 'pending', { bv_pi: pi.id, bv_pm: typeof pi.payment_method === 'string' ? pi.payment_method : (pi.payment_method?.id || '') }));
  }
  const si = s.setup_intent;
  if (!si || si.status !== 'succeeded') return c;
  return notifyPending(await setState(c.id, 'pending', { bv_pm: si.payment_method }));
}

async function notifyPending(c) {
  const b = toBooking(c);
  await Promise.all([sendMail('received', b), sendMail('owner', b), sendSms(b), sendPush(b)]);
  return c;
}

export function json(res, code, body) {
  res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body !== undefined && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = []; for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

export function isAdmin(req) {
  const k = process.env.ADMIN_KEY;
  const got = req.headers['x-admin-key'];
  if (!k || !got || got.length !== k.length) return false;
  let d = 0; for (let i = 0; i < k.length; i++) d |= k.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}
