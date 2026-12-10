// POST /api/checkout  -> starts a Stripe Checkout page for a reservation request.
// Pick-up within 5 days: the card is authorized (held), not charged.
// Pick-up further out: the card is saved, nothing is held or charged.
// Either way the customer is charged only when Jeph approves.
import { stripe, validate, readBody, json, findBookings, toBooking, overlaps, today, addDays, diffDays, HOLD_WINDOW_DAYS } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' });
  let v;
  try { v = validate(await readBody(req)); } catch { return json(res, 400, { error: 'Bad request' }); }
  if (v.error) return json(res, 400, v);
  try {
    const st = stripe();
    // One van: refuse dates that clash with a booking that is pending, approved, or being paid right now.
    const now = Math.floor(Date.now() / 1000);
    const busy = (await findBookings(['pending', 'approved', 'checkout'])).map(toBooking)
      .filter(b => b.state !== 'checkout' || now - b.created < 32 * 60);
    if (busy.some(b => overlaps(v.pickup, v.ret, b.pickup, b.ret)))
      return json(res, 409, { error: 'Sorry, the van is already reserved for some of those dates. Please pick other dates or call (786) 867-0245.' });

    const hold = diffDays(today(), v.pickup) <= HOLD_WINDOW_DAYS;
    const customer = await st.customers.create({
      name: v.name, email: v.email, phone: v.phone,
      metadata: { bv: '1', bv_state: 'checkout', bv_mode: hold ? 'hold' : 'saved', bv_pickup: v.pickup, bv_return: v.ret, bv_city: v.city, bv_trip: v.trip, bv_pax: v.pax, bv_days: String(v.days), bv_amount: String(v.amount) }
    });
    const origin = process.env.SITE_URL || `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
    const label = `BlackValue 15-passenger van, ${v.days} day${v.days > 1 ? 's' : ''} (${v.pickup} to ${v.ret}, ${v.city})`;
    const common = {
      customer: customer.id,
      success_url: `${origin}/api/booked?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#reserve`,
      expires_at: now + 31 * 60,
      metadata: { bv_customer: customer.id }
    };
    const session = hold
      ? await st.checkout.sessions.create({
          ...common, mode: 'payment', payment_method_types: ['card'],
          line_items: [{ quantity: v.days, price_data: { currency: 'usd', unit_amount: 30000, product_data: { name: 'Van rental, per day', description: label } } }],
          payment_intent_data: { capture_method: 'manual', setup_future_usage: 'off_session', receipt_email: v.email, description: label, metadata: { bv_customer: customer.id } },
          custom_text: { submit: { message: 'Your card is only held, not charged. You are charged only when we confirm your reservation. If we do not confirm it, the hold is released automatically. If the van is returned dirty, a $25 cleaning fee is charged to this card.' } }
        })
      : await st.checkout.sessions.create({
          ...common, mode: 'setup', currency: 'usd', payment_method_types: ['card'],
          setup_intent_data: { description: label, metadata: { bv_customer: customer.id } },
          custom_text: { submit: { message: `Nothing is charged now. When we confirm your reservation, $${v.amount} is charged to this card. If we do not confirm it, nothing is charged. If the van is returned dirty, a $25 cleaning fee is charged to this card.` } }
        });
    await st.customers.update(customer.id, { metadata: { bv_session: session.id } });
    return json(res, 200, { url: session.url });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: 'We could not start the payment page. Please call (786) 867-0245.' });
  }
}
