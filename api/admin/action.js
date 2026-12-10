// POST /api/admin/action {id, action:'approve'|'decline'|'cleaning'|'remove'}  (header x-admin-key)
import { isAdmin, json, readBody, stripe, toBooking, setState, CLEANING_FEE, findBookings, overlaps } from '../_lib.js';
import { sendMail } from '../_mail.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  if (!isAdmin(req)) return json(res, 401, { error: 'Wrong admin key' });
  const { id, action, spot, time, rtime, note } = await readBody(req);
  const clip = (t, n = 300) => String(t || '').trim().slice(0, n);
  if (!/^cus_/.test(id || '') || !['approve', 'decline', 'cleaning', 'remove'].includes(action)) return json(res, 400, { error: 'Bad request' });
  const st = stripe();
  try {
    const b = toBooking(await st.customers.retrieve(id));
    if (action === 'remove') {
      // Delete a booking that was never approved (e.g. a test). Releases any hold first. No email is sent.
      if (b.state === 'approved') return json(res, 409, { error: 'An approved rental cannot be removed.' });
      if (b.mode === 'hold' && b.pi) await st.paymentIntents.cancel(b.pi).catch(e => { if (e.code !== 'payment_intent_unexpected_state') throw e; });
      await st.customers.del(id);
      return json(res, 200, { ok: true, state: 'removed' });
    }
    if (action === 'cleaning') {
      if (b.state !== 'approved') return json(res, 409, { error: 'Only an approved rental can get a cleaning fee.' });
      if (b.cleaning) return json(res, 409, { error: 'The cleaning fee was already charged for this rental.' });
      if (!b.pm) return json(res, 409, { error: 'No saved card for this rental. Ask the customer to pay the fee another way.' });
      try {
        const pi = await st.paymentIntents.create({
          amount: CLEANING_FEE * 100, currency: 'usd', customer: id, payment_method: b.pm,
          off_session: true, confirm: true, receipt_email: b.email,
          description: `BlackValue cleaning fee, rental ${b.pickup} to ${b.ret}`, metadata: { bv_customer: id, bv_kind: 'cleaning' }
        });
        await st.customers.update(id, { metadata: { bv_clean: pi.id } });
        await sendMail('cleaning', b);
        return json(res, 200, { ok: true, state: 'approved' });
      } catch (e) { return json(res, 402, { error: `The card was declined (${e.message}). Ask the customer to pay the fee another way.` }); }
    }
    if (b.state !== 'pending') return json(res, 409, { error: `This booking is already ${b.state}.` });
    if (action === 'approve') {
      const clash = (await findBookings(['approved'])).map(toBooking).find(o => o.id !== id && overlaps(b.pickup, b.ret, o.pickup, o.ret));
      if (clash) return json(res, 409, { error: `These dates overlap a confirmed rental (${clash.pickup} to ${clash.ret}, ${clash.name}). Decline this request.` });
      const details = { bv_spot: clip(spot, 300), bv_time: clip(time, 60), bv_rtime: clip(rtime, 60), bv_msg: clip(note, 450) };
      const confirmed = { ...b, spot: details.bv_spot, time: details.bv_time, rtime: details.bv_rtime, note: details.bv_msg };
      if (b.mode === 'hold') {
        await st.paymentIntents.capture(b.pi);
      } else {
        try {
          const pi = await st.paymentIntents.create({
            amount: b.amount * 100, currency: 'usd', customer: id, payment_method: b.pm,
            off_session: true, confirm: true, receipt_email: b.email,
            description: `BlackValue van ${b.pickup} to ${b.ret}, ${b.city}`, metadata: { bv_customer: id }
          });
          await setState(id, 'approved', { bv_pi: pi.id, ...details });
          await sendMail('confirmed', confirmed);
          return json(res, 200, { ok: true, state: 'approved' });
        } catch (e) {
          return json(res, 402, { error: `The card was declined (${e.message}). The booking is still pending. Call the customer for another card, or decline it.` });
        }
      }
      await setState(id, 'approved', details);
      await sendMail('confirmed', confirmed);
      return json(res, 200, { ok: true, state: 'approved' });
    }
    // decline: release the hold, or forget the saved card
    if (b.mode === 'hold' && b.pi) await st.paymentIntents.cancel(b.pi).catch(e => { if (e.code !== 'payment_intent_unexpected_state') throw e; });
    if (b.pm) await st.paymentMethods.detach(b.pm).catch(() => {});
    await setState(id, 'declined');
    await sendMail('declined', b);
    return json(res, 200, { ok: true, state: 'declined' });
  } catch (e) { console.error(e); return json(res, 500, { error: e.message || 'Something went wrong' }); }
}
