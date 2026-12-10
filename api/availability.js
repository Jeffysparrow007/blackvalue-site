// GET /api/availability -> confirmed (approved) rental date ranges, so the booking calendar can cross them out.
// Returns dates only, never customer details.
import { json, findBookings, toBooking, today } from './_lib.js';
export default async function handler(req, res) {
  try {
    const t = today();
    const booked = (await findBookings(['approved'])).map(toBooking)
      .filter(b => b.ret && b.ret >= t)
      .map(b => ({ from: b.pickup, to: b.ret }));
    res.statusCode = 200; res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    return res.end(JSON.stringify({ booked }));
  } catch (e) { console.error(e); return json(res, 200, { booked: [] }); }
}
