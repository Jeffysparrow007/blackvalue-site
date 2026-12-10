// GET /api/admin/bookings  (header x-admin-key) -> bookings for Jeph's approval page
import { isAdmin, json, findBookings, toBooking } from '../_lib.js';
export default async function handler(req, res) {
  if (!isAdmin(req)) return json(res, 401, { error: 'Wrong admin key' });
  try {
    const all = (await findBookings(['checkout', 'pending', 'approved', 'declined', 'expired'])).map(toBooking);
    all.sort((a, b) => (a.pickup < b.pickup ? -1 : 1));
    return json(res, 200, { bookings: all.map(({ pm, ...b }) => b) });
  } catch (e) { console.error(e); return json(res, 500, { error: 'Could not load bookings' }); }
}
