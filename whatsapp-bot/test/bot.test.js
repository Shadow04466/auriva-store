import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OrderStore, normalizePhone } from '../src/store.js';
import { buildCodConfirmationPayload, handleIncomingMessage } from '../src/bot.js';
import { parseShopifyOrder, parseWooCommerceOrder, createServer } from '../src/server.js';

function createTempStore() {
  const tmpFile = path.join(os.tmpdir(), `orders-${Date.now()}-${Math.random()}.json`);
  return {
    store: new OrderStore(tmpFile),
    cleanup: () => fs.rmSync(tmpFile, { force: true }),
  };
}

test('normalizePhone converts Pakistani 03xx numbers to 923xx', () => {
  assert.equal(normalizePhone('0300-1234567'), '923001234567');
  assert.equal(normalizePhone('+92 321 7654321'), '923217654321');
});

test('handleIncomingMessage shows catalog on option 1 and menu on greeting', () => {
  const { store, cleanup } = createTempStore();
  try {
    const menu = handleIncomingMessage({ from: '923001234567', text: 'Salam', orderStore: store });
    assert.match(menu, /New Unstitched Collection/);

    const catalog = handleIncomingMessage({ from: '923001234567', text: '1', orderStore: store });
    assert.match(catalog, /SUIT-001/);
    assert.match(catalog, /PKR 3590/);
  } finally {
    cleanup();
  }
});

test('COD confirmation button updates order status to CONFIRMED', () => {
  const { store, cleanup } = createTempStore();
  try {
    store.upsertOrder({ orderId: '1042', phone: '923001234567', status: 'PENDING_CONFIRMATION' });
    const reply = handleIncomingMessage({
      from: '923001234567',
      buttonId: 'CONFIRM_1042',
      orderStore: store,
    });
    assert.match(reply, /\*#1042\* confirm ho gaya hai/);
    const saved = store.readAll().find((o) => o.orderId === '1042');
    assert.equal(saved.status, 'CONFIRMED');
  } finally {
    cleanup();
  }
});

test('Shopify and WooCommerce payloads parse into normalized COD orders', () => {
  const shopify = parseShopifyOrder({
    order_number: 2001,
    total_price: '3590.00',
    shipping_address: { name: 'Ayesha Khan', phone: '03001112233', city: 'Lahore' },
  });
  assert.deepEqual(shopify, {
    orderId: '2001',
    phone: '923001112233',
    customerName: 'Ayesha Khan',
    totalPkr: '3590.00',
    city: 'Lahore',
    source: 'shopify',
  });

  const woo = parseWooCommerceOrder({
    id: 505,
    total: '4250',
    billing: { first_name: 'Sana', last_name: 'Tariq', phone: '03219998877', city: 'Faisalabad' },
  });
  assert.deepEqual(woo, {
    orderId: '505',
    phone: '923219998877',
    customerName: 'Sana Tariq',
    totalPkr: '4250',
    city: 'Faisalabad',
    source: 'woocommerce',
  });

  const payload = buildCodConfirmationPayload(woo);
  assert.equal(payload.to, '923219998877');
  assert.equal(payload.interactive.action.buttons[0].reply.id, 'CONFIRM_505');
});

test('CONFIRM and CANCEL reject non-owner phone numbers', () => {
  const { store, cleanup } = createTempStore();
  try {
    store.upsertOrder({ orderId: '3001', phone: '923001234567', status: 'PENDING_CONFIRMATION' });
    const confirmReply = handleIncomingMessage({
      from: '923219999999',
      buttonId: 'CONFIRM_3001',
      orderStore: store,
    });
    assert.match(confirmReply, /registered nahi hai/);
    assert.equal(store.readAll().find((o) => o.orderId === '3001').status, 'PENDING_CONFIRMATION');

    const cancelReply = handleIncomingMessage({
      from: '923219999999',
      buttonId: 'CANCEL_3001',
      orderStore: store,
    });
    assert.match(cancelReply, /registered nahi hai/);
    assert.equal(store.readAll().find((o) => o.orderId === '3001').status, 'PENDING_CONFIRMATION');
  } finally {
    cleanup();
  }
});

test('GET /orders requires BOT_ADMIN_TOKEN', async () => {
  const { store, cleanup } = createTempStore();
  const prevToken = process.env.BOT_ADMIN_TOKEN;
  process.env.BOT_ADMIN_TOKEN = 'test-secret-123';
  const server = createServer({ orderStore: store });

  const invoke = (headers = {}) =>
    new Promise((resolve) => {
      const req = { method: 'GET', url: '/orders', headers: { host: 'localhost', ...headers } };
      let statusCode = 0;
      let body = '';
      const res = {
        writeHead(code) {
          statusCode = code;
        },
        end(chunk = '') {
          body += chunk;
          resolve({ status: statusCode, body: JSON.parse(body || '{}') });
        },
      };
      server.emit('request', req, res);
    });

  try {
    const unauth = await invoke();
    assert.equal(unauth.status, 401);

    const auth = await invoke({ authorization: 'Bearer test-secret-123' });
    assert.equal(auth.status, 200);
    assert.deepEqual(auth.body, { orders: [] });
  } finally {
    if (prevToken === undefined) delete process.env.BOT_ADMIN_TOKEN;
    else process.env.BOT_ADMIN_TOKEN = prevToken;
    cleanup();
  }
});
