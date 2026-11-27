import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OrderStore, normalizePhone } from '../src/store.js';
import { buildCodConfirmationPayload, handleIncomingMessage } from '../src/bot.js';
import { parseShopifyOrder, parseWooCommerceOrder } from '../src/server.js';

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
