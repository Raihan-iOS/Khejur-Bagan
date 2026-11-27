const unitPrice = 919;
const fees = {dhaka: 60, outside: 120};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function reply(body, status) {
  return Response.json(body, {status, headers: {'Cache-Control':'no-store'}});
}

export async function placeOrder(request, db) {
  if (request.method !== 'POST') return new Response(null, {status:405, headers:{Allow:'POST'}});
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply({error:'json_required'},415);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return reply({error:'origin'},403);
  let input;
  try { input = await request.json(); } catch { return reply({error:'invalid_json'},400); }
  if (!input || typeof input !== 'object') return reply({error:'invalid_order'},400);
  const {requestId, quantity, area, payment, phone} = input;
  const address = typeof input.address === 'string' ? input.address.trim() : '';
  if (typeof requestId !== 'string' || !uuid.test(requestId) || !Number.isInteger(quantity) ||
      quantity < 1 || quantity > 99 || typeof area !== 'string' || !Object.hasOwn(fees, area) ||
      payment !== 'cod' || typeof phone !== 'string' || !/^01[3-9][0-9]{8}$/.test(phone) ||
      address.length < 5 || address.length > 500) return reply({error:'invalid_order'},400);

  const fee = fees[area];
  const total = quantity * unitPrice + fee;
  const reference = 'KB-' + crypto.randomUUID().replaceAll('-','').slice(0,14).toUpperCase();
  try {
    // A repeated confirmation returns the original receipt, including after a lost response.
    await db.prepare(`INSERT INTO orders
      (request_id,order_id,quantity,unit_price,delivery_fee,total,area,address,phone,payment)
      VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(request_id) DO NOTHING`)
      .bind(requestId, reference, quantity, unitPrice, fee, total, area, address, phone, payment).run();
    const saved = await db.prepare('SELECT order_id FROM orders WHERE request_id = ?').bind(requestId).first();
    if (!saved) return reply({error:'storage_unavailable'},503);
    return reply({orderId:saved.order_id},201);
  } catch {
    return reply({error:'storage_unavailable'},503);
  }
}
