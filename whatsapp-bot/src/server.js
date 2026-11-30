import http from 'node:http';
import crypto from 'node:crypto';
import { OrderStore, normalizePhone } from './store.js';
import { buildCodConfirmationPayload, handleIncomingMessage } from './bot.js';
import { buildTextPayload, sendWhatsAppPayload } from './whatsapp-client.js';

export function parseShopifyOrder(body) {
  const orderId = String(body.order_number || body.name || body.id || '').replace(/^#/, '');
  const phone = body.phone || body.shipping_address?.phone || body.customer?.phone || '';
  const customerName =
    body.shipping_address?.name ||
    [body.customer?.first_name, body.customer?.last_name].filter(Boolean).join(' ') ||
    'Customer';
  const totalPkr = body.total_price || body.current_total_price || '0';
  const city = body.shipping_address?.city || 'Pakistan';
  return { orderId, phone: normalizePhone(phone), customerName, totalPkr, city, source: 'shopify' };
}

export function parseWooCommerceOrder(body) {
  const orderId = String(body.number || body.id || '');
  const phone = body.billing?.phone || body.shipping?.phone || '';
  const customerName =
    [body.billing?.first_name, body.billing?.last_name].filter(Boolean).join(' ') || 'Customer';
  const totalPkr = body.total || '0';
  const city = body.shipping?.city || body.billing?.city || 'Pakistan';
  return { orderId, phone: normalizePhone(phone), customerName, totalPkr, city, source: 'woocommerce' };
}

export function verifyHmac(rawBody, signatureHeader, secret, encoding = 'base64') {
  if (!secret) return true;
  if (!signatureHeader) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest(encoding);
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function isBotAdminAuthorized(req) {
  const expected = String(process.env.BOT_ADMIN_TOKEN || process.env.ADMIN_PASSWORD || '').trim();
  if (!expected) return false;
  const authHeader = String(req.headers['authorization'] || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken = String(req.headers['x-admin-token'] || '').trim();
  const provided = bearer || headerToken;
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createServer({ orderStore = new OrderStore(), sendFn = sendWhatsAppPayload } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (req.method === 'GET' && url.pathname === '/health') {
      return sendJson(res, 200, { ok: true, service: 'clothing-whatsapp-bot' });
    }

    if (req.method === 'GET' && url.pathname === '/orders') {
      if (!isBotAdminAuthorized(req)) {
        return sendJson(res, 401, { error: 'Unauthorized' });
      }
      return sendJson(res, 200, { orders: orderStore.readAll() });
    }

    if (req.method === 'GET' && url.pathname === '/webhook/whatsapp') {
      const mode = url.searchParams.get('hub.mode');
      const token = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');
      const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'faisalabad_verify_token';

      if (mode === 'subscribe' && token === expectedToken) {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end(challenge || '');
      }
      return sendJson(res, 403, { error: 'Verification failed' });
    }

    if (req.method !== 'POST') {
      return sendJson(res, 404, { error: 'Not found' });
    }

    const rawBody = await readRawBody(req);
    let body = {};
    try {
      body = rawBody.length ? JSON.parse(rawBody.toString('utf8')) : {};
    } catch {
      return sendJson(res, 400, { error: 'Invalid JSON' });
    }

    try {
      if (url.pathname === '/webhook/whatsapp') {
        const message = body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
        if (message) {
          const from = message.from;
          const text = message.text?.body || '';
          const buttonId = message.interactive?.button_reply?.id || '';
          const replyText = handleIncomingMessage({
            from,
            text,
            buttonId,
            orderStore,
            brandName: process.env.BRAND_NAME || 'Faisalabad Fabrics',
          });
          await sendFn(buildTextPayload(from, replyText));
        }
        return sendJson(res, 200, { status: 'received' });
      }

      if (url.pathname === '/webhook/shopify/order') {
        const sig = req.headers['x-shopify-hmac-sha256'];
        if (!verifyHmac(rawBody, sig, process.env.SHOPIFY_WEBHOOK_SECRET, 'base64')) {
          return sendJson(res, 401, { error: 'Invalid Shopify signature' });
        }
        const order = parseShopifyOrder(body);
        if (!order.orderId || !order.phone) {
          return sendJson(res, 400, { error: 'Missing orderId or phone' });
        }
        orderStore.upsertOrder({ ...order, status: 'PENDING_CONFIRMATION' });
        await sendFn(buildCodConfirmationPayload(order));
        return sendJson(res, 200, { status: 'confirmation_sent', orderId: order.orderId });
      }

      if (url.pathname === '/webhook/woocommerce/order') {
        const sig = req.headers['x-wc-webhook-signature'];
        if (!verifyHmac(rawBody, sig, process.env.WOOCOMMERCE_WEBHOOK_SECRET, 'base64')) {
          return sendJson(res, 401, { error: 'Invalid WooCommerce signature' });
        }
        const order = parseWooCommerceOrder(body);
        if (!order.orderId || !order.phone) {
          return sendJson(res, 400, { error: 'Missing orderId or phone' });
        }
        orderStore.upsertOrder({ ...order, status: 'PENDING_CONFIRMATION' });
        await sendFn(buildCodConfirmationPayload(order));
        return sendJson(res, 200, { status: 'confirmation_sent', orderId: order.orderId });
      }

      return sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  });
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isMain) {
  const port = Number(process.env.PORT || 3000);
  const server = createServer();
  server.listen(port, () => {
    console.log(`WhatsApp Clothing Bot listening on http://localhost:${port}`);
  });
}
