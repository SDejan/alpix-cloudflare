const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (value, max = 500) => String(value ?? '').trim().slice(0, max);
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
  },
});
const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

async function handleOrder(request, env) {
  if (request.method !== 'POST') {
    return json({ error: 'Dovoljena je samo oddaja naročila.' }, 405);
  }

  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return json({ error: 'Neveljaven format naročila.' }, 400);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Neveljaven format naročila.' }, 400);
  }

  // Honeypot: quietly accept automated submissions without sending email.
  if (clean(body.website, 200)) return json({ ok: true });

  const order = {
    name: clean(body.name, 100),
    email: clean(body.email, 200),
    phone: clean(body.phone, 40),
    quantity: Number(body.quantity),
    address: clean(body.address, 180),
    postalCode: clean(body.postalCode, 20),
    city: clean(body.city, 100),
    country: clean(body.country, 80),
    notes: clean(body.notes, 1000),
  };

  if (
    !order.name ||
    !EMAIL_RE.test(order.email) ||
    !Number.isInteger(order.quantity) ||
    order.quantity < 1 ||
    order.quantity > 100 ||
    !order.address ||
    !order.postalCode ||
    !order.city ||
    !order.country ||
    body.privacy !== 'on'
  ) {
    return json({ error: 'Preverite obvezna polja in poskusite znova.' }, 400);
  }

  const apiKey = env.RESEND_API_KEY;
  const from = env.ORDER_FROM_EMAIL;
  const adminEmail = env.ADMIN_ORDER_EMAIL || 'info@alpix.si';
  if (!apiKey || !from) {
    return json({
      error: 'Sprejem naročil še ni aktiviran. Prosimo, pišite na info@alpix.si.',
    }, 503);
  }

  const address = `${order.address}, ${order.postalCode} ${order.city}, ${order.country}`;
  const notes = order.notes ? safe(order.notes).replace(/\n/g, '<br>') : '—';
  const adminHtml = `<h2>Novo naročilo – Alpix koledar 2027</h2><p><b>Ime:</b> ${safe(order.name)}<br><b>E-pošta:</b> ${safe(order.email)}<br><b>Telefon:</b> ${safe(order.phone || '—')}<br><b>Količina:</b> ${order.quantity}<br><b>Dostava:</b> ${safe(address)}<br><b>Opombe:</b><br>${notes}</p>`;
  const customerHtml = `<p>Pozdravljeni, ${safe(order.name)}!</p><p>Hvala za vaše naročilo koledarja <b>Alpix 2027 – Skriti kotički slovenskih Alp</b>.</p><p>Prejeli smo vaše naročilo za <b>${order.quantity} ${order.quantity === 1 ? 'koledar' : 'koledarjev'}</b>. Podrobnosti glede plačila in dostave vam bomo poslali naknadno.</p><p>Lep pozdrav,<br>ALPIX<br><a href="mailto:info@alpix.si">info@alpix.si</a></p>`;

  const send = (to, subject, html, replyTo) => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }),
  });

  try {
    const [adminResponse, customerResponse] = await Promise.all([
      send(adminEmail, `Novo naročilo koledarja 2027 – ${order.name}`, adminHtml, order.email),
      send(order.email, 'Potrditev naročila – Alpix koledar 2027', customerHtml, adminEmail),
    ]);
    if (!adminResponse.ok || !customerResponse.ok) {
      const detail = await (!adminResponse.ok ? adminResponse : customerResponse).text();
      console.error('Resend email error:', detail);
      return json({
        error: 'Naročila trenutno ni bilo mogoče poslati. Poskusite pozneje ali pišite na info@alpix.si.',
      }, 502);
    }
    return json({ ok: true });
  } catch (error) {
    console.error('Order email error:', error);
    return json({
      error: 'Pri pošiljanju naročila je prišlo do napake. Poskusite znova.',
    }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/order' || url.pathname === '/api/order/') {
      return handleOrder(request, env);
    }
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) headers.set(key, value);
    return new Response(response.body, { status: response.status, headers });
  },
};
