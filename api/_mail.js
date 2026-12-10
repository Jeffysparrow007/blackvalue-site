// Branded emails, sent through Resend (https://resend.com, free tier). If RESEND_API_KEY is not set, emails are skipped.
const OWNER = () => process.env.OWNER_EMAIL || 'jephthe58@gmail.com';
const FROM = () => process.env.MAIL_FROM || 'BlackValue <reservations@blackvaluerentals.com>';
const SITE = () => process.env.SITE_URL || 'https://blackvaluerentals.com';
const PHONE = '(786) 867-0245';

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtDate = iso => { try { return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); } catch { return iso; } };

function layout(title, intro, rows, body, cta) {
  const tr = rows.map(([k, v]) => `<tr><td style="padding:10px 0;color:#8a8a90;font-size:14px;width:38%;border-bottom:1px solid #26262b">${esc(k)}</td><td style="padding:10px 0;color:#f5f5f4;font-size:15px;font-weight:600;border-bottom:1px solid #26262b">${v}</td></tr>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#0a0a0b;font-family:Inter,Helvetica,Arial,sans-serif;color:#f5f5f4">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0b;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#161618;border:1px solid #26262b;border-radius:16px;overflow:hidden">
<tr><td style="padding:22px 28px;border-bottom:1px solid #26262b;font-size:19px;font-weight:700;letter-spacing:-.02em;color:#fff">BlackValue</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;letter-spacing:-.02em;color:#fff">${esc(title)}</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#c4c4c8">${intro}</p>
${tr ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px">${tr}</table>` : ''}
${body}
${cta ? `<p style="margin:24px 0 0"><a href="${cta[1]}" style="display:inline-block;background:#f5f5f4;color:#0a0a0b;text-decoration:none;font-weight:600;font-size:15px;padding:13px 22px;border-radius:999px">${esc(cta[0])}</a></p>` : ''}
</td></tr>
<tr><td style="padding:20px 28px;border-top:1px solid #26262b;font-size:12px;line-height:1.6;color:#76767c">Questions? Call or text ${PHONE} or reply to this email.<br>BlackValue is a brand of Stargalkay Transportation LLC. The rental van is the property of Stargalkay Transportation LLC.<br>&copy; ${new Date().getFullYear()} BlackValue. All rights reserved.</td></tr>
</table></td></tr></table></body></html>`;
}
const first = b => String(b.name || 'there').trim().split(' ')[0];
const p = t => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#c4c4c8">${t}</p>`;
const h2 = t => `<h2 style="margin:22px 0 10px;font-size:17px;color:#fff">${esc(t)}</h2>`;
const ul = items => `<ul style="margin:0 0 14px;padding-left:20px;font-size:15px;line-height:1.7;color:#c4c4c8">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const tripRows = b => [
  ['Pick-up', `${esc(fmtDate(b.pickup))}${b.time ? ', ' + esc(b.time) : ''}`],
  ['Return', `${esc(fmtDate(b.ret))}${b.rtime ? ', ' + esc(b.rtime) : ''}`],
  ['City', esc(b.city)],
  ...(b.trip ? [['Trip', `${esc(b.trip)}${b.pax ? ', ' + esc(b.pax) + ' passengers' : ''}`]] : []),
  ['Rental', `${b.days} day${b.days > 1 ? 's' : ''}, $${b.amount}`]
];

const RULES = ul([
  'Bring the driver\'s license you sent us. Only named drivers may drive.',
  'Drive sober at all times. Driving under the influence ends the rental.',
  'No smoking or vaping in the van.',
  'Dogs are welcome. Please clean up after them.',
  'The van takes diesel only. Never put gasoline in it.',
  'Return the van on time, clean, with trash removed and the same fuel level. A van returned dirty has a $25 cleaning fee.',
  'Up to 15 people, the driver included, and everyone wears a seat belt.',
  `Report any accident, damage or warning light right away at ${PHONE}. Damage and accidents are handled by Stargalkay Transportation LLC and its insurance.`
]);

export const templates = {
  received: b => ({
    to: b.email, subject: 'We got your BlackValue van request',
    html: layout('Your request is pending', `Hi ${esc(first(b))}, thanks for choosing BlackValue. Your card is <b>held, not charged</b>. We will review your request and email you as soon as it's confirmed.`, tripRows(b),
      h2('Next step: send your license') + p(`Text a photo of the front and back of the driver's license to <b>${PHONE}</b>, or reply to this email with it attached. We use it only to verify the driver and delete it after the rental.`) +
      p('If we can\'t confirm your request, the hold on your card is released automatically and you pay nothing.'))
  }),
  owner: b => ({
    to: OWNER(), subject: `New reservation: ${b.pickup} to ${b.ret}, ${b.city} ($${b.amount})`,
    html: layout('New reservation request', `${esc(b.name)} wants the van. Approve or decline it on your reservations page.`,
      [...tripRows(b), ['Phone', `<a style="color:#8fb6d8" href="tel:${esc(b.phone)}">${esc(b.phone)}</a>`], ['Email', esc(b.email)], ['Card', b.mode === 'hold' ? 'Held now, charged when you approve' : 'Saved, charged when you approve']],
      p('If you don\'t approve it by the pick-up day, the card is released automatically.'), ['Open reservations', SITE() + '/admin.html'])
  }),
  confirmed: b => ({
    to: b.email, subject: 'You\'re confirmed: your BlackValue van is booked',
    html: layout('You\'re confirmed!', `Hi ${esc(first(b))}, your 15-passenger van is reserved. Your card has been charged $${b.amount}, and Stripe will email you a receipt.`,
      [...tripRows(b), ['Pick-up spot', b.spot ? esc(b.spot) : 'We will text you the exact spot']],
      (b.note ? h2('Note from BlackValue') + p(esc(b.note)) : '') + h2('Rental rules') + RULES +
      p(`Need to change something? Call or text <b>${PHONE}</b>. Free cancellation up to 48 hours before pick-up.`), ['Read the full rental policy', SITE() + '/policy.html'])
  }),
  declined: b => ({
    to: b.email, subject: 'About your BlackValue van request',
    html: layout('We couldn\'t confirm your request', `Hi ${esc(first(b))}, sorry, the van isn't available for these dates. The hold on your card has been released, and you were not charged.`, tripRows(b),
      p(`Call or text ${PHONE} and we'll help you find other dates.`), ['See other dates', SITE() + '/#reserve'])
  }),
  expired: b => ({
    to: b.email, subject: 'Your BlackValue van request was released',
    html: layout('Your request was released', `Hi ${esc(first(b))}, we couldn't confirm your request in time, so the hold on your card was released automatically. You were not charged.`, tripRows(b),
      p(`Call or text ${PHONE} if you still need a van.`), ['Book again', SITE() + '/#reserve'])
  }),
  cleaning: b => ({
    to: b.email, subject: 'BlackValue cleaning fee',
    html: layout('Cleaning fee charged', `Hi ${esc(first(b))}, thanks for renting with BlackValue. The van came back needing cleaning, so the $25 cleaning fee from our rental policy was charged to your card.`, tripRows(b),
      p(`Questions? Call or text ${PHONE}.`))
  })
};

// Short text alert to Jeph's phone through T-Mobile's free email-to-text address (keep under ~160 characters).
const OWNER_SMS = () => process.env.OWNER_SMS || '7868670245@tmomail.net';
export async function sendSms(b) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { skipped: true };
  const text = `BlackValue booking: ${b.name}, ${b.pickup} to ${b.ret}, ${b.city}, $${b.amount}. ${b.phone}`.slice(0, 155);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [OWNER_SMS()], subject: 'New booking', text })
    });
    if (!r.ok) console.error('sms failed', r.status, await r.text());
    return { ok: r.ok };
  } catch (e) { console.error('sms error', e.message); return { ok: false }; }
}

export async function sendMail(kind, booking) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !templates[kind]) return { skipped: true };
  try {
    const m = templates[kind](booking);
    if (!m.to) return { skipped: true };
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [m.to], reply_to: OWNER(), subject: m.subject, html: m.html })
    });
    if (!r.ok) console.error('email failed', kind, r.status, await r.text());
    return { ok: r.ok };
  } catch (e) { console.error('email error', kind, e.message); return { ok: false }; }
}

// Instant phone alert for Jeph through the free ntfy app (https://ntfy.sh). Subscribe to this topic in the app.
const NTFY_TOPIC = () => process.env.NTFY_TOPIC || 'bv-bbbca7bb7a10ef3a';
export async function sendPush(b) {
  try {
    const r = await fetch('https://ntfy.sh/' + NTFY_TOPIC(), {
      method: 'POST',
      headers: { Title: 'New BlackValue booking', Priority: 'high', Tags: 'minibus', Click: SITE() + '/admin.html' },
      body: `${b.name}: ${b.pickup} to ${b.ret}, ${b.city}, ${b.days} days, $${b.amount}. Phone ${b.phone}. Tap to approve or decline.`
    });
    if (!r.ok) console.error('push failed', r.status);
    return { ok: r.ok };
  } catch (e) { console.error('push error', e.message); return { ok: false }; }
}
