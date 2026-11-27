import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');

export function loadCatalog(catalogPath = path.join(DATA_DIR, 'catalog.json')) {
  const raw = fs.readFileSync(catalogPath, 'utf8');
  return JSON.parse(raw);
}

export function normalizePhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('03') && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export class OrderStore {
  constructor(ordersPath = path.join(DATA_DIR, 'orders.json')) {
    this.ordersPath = ordersPath;
    if (!fs.existsSync(this.ordersPath)) {
      fs.writeFileSync(this.ordersPath, '[]', 'utf8');
    }
  }

  readAll() {
    return JSON.parse(fs.readFileSync(this.ordersPath, 'utf8'));
  }

  saveAll(orders) {
    fs.writeFileSync(this.ordersPath, JSON.stringify(orders, null, 2), 'utf8');
  }

  upsertOrder(order) {
    const orders = this.readAll();
    const idx = orders.findIndex((o) => o.orderId === order.orderId);
    if (idx >= 0) {
      orders[idx] = { ...orders[idx], ...order, updatedAt: new Date().toISOString() };
    } else {
      orders.push({ ...order, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    }
    this.saveAll(orders);
    return orders.find((o) => o.orderId === order.orderId);
  }

  updateLatestByPhone(phone, status) {
    const normalized = normalizePhone(phone);
    const orders = this.readAll();
    for (let i = orders.length - 1; i >= 0; i -= 1) {
      if (normalizePhone(orders[i].phone) === normalized) {
        orders[i].status = status;
        orders[i].updatedAt = new Date().toISOString();
        this.saveAll(orders);
        return orders[i];
      }
    }
    return null;
  }
}
