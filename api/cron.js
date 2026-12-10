// Daily job (vercel.json crons). Automatic reversal:
// - a pending booking that Jeph has not approved by its pick-up day is released (hold cancelled / saved card removed)
// - a hold that is 6 days old is released before the card network would drop it anyway
// - abandoned card pages are cleaned up
import { stripe, findBookings, toBooking, setState, today } from './_lib.js';
import { sendMail } from './_mail.js';
export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) { res.statusCode = 401; return res.end(); }
  const st = stripe(); const t = today(); const now = Date.now() / 1000; const done = [];
  for (const b of (await findBookings(['pending', 'checkout'])).map(toBooking)) {
    try {
      if (b.state === 'checkout') { if (now - b.created > 3600) { await setState(b.id, 'abandoned'); done.push([b.id, 'abandoned']); } continue; }
      const tooOld = b.mode === 'hold' && now - b.created > 6 * 86400;
      if (b.pickup <= t || tooOld) {
        if (b.mode === 'hold' && b.pi) await st.paymentIntents.cancel(b.pi).catch(e => { if (e.code !== 'payment_intent_unexpected_state') throw e; });
        if (b.pm) await st.paymentMethods.detach(b.pm).catch(() => {});
        await setState(b.id, 'expired', { bv_note: 'Not approved in time; released automatically' });
        await sendMail('expired', b);
        done.push([b.id, 'expired']);
      }
    } catch (e) { console.error(b.id, e.message); }
  }
  res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: true, done }));
}
