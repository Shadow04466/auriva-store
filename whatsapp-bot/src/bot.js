import { loadCatalog, normalizePhone } from './store.js';

export function buildMainMenuMessage(brandName = 'Faisalabad Fabrics') {
  return [
    `Assalam-o-Alaikum! *${brandName}* mein khush amdeed.`,
    '',
    'Neeche diye gaye number reply karein:',
    '1️⃣ *New Unstitched Collection* (Rates & Suits)',
    '2️⃣ *Fabric & Cutting Details*',
    '3️⃣ *Delivery & COD Charges*',
    '4️⃣ *Order Confirm / Support*',
  ].join('\n');
}

export function buildCatalogMessage(catalog = loadCatalog()) {
  const active = catalog.filter((item) => item.inStock);
  const lines = ['*Hamari Latest Unstitched Collection:*', ''];
  for (const item of active) {
    lines.push(`• *${item.name}* (${item.id})`);
    lines.push(`  Fabric: ${item.fabric}`);
    lines.push(`  Cutting: ${item.cutting}`);
    lines.push(`  Price: *PKR ${item.pricePkr}*`);
    lines.push('');
  }
  lines.push('Order karne ke liye suit ka *Code* (maslan `SUIT-001`) aur apna *Shehar/Address* bhejein.');
  return lines.join('\n');
}

export function buildCodConfirmationPayload({ orderId, customerName, totalPkr, city, phone }) {
  return {
    messaging_product: 'whatsapp',
    to: normalizePhone(phone),
    type: 'interactive',
    interactive: {
      type: 'button',
      body: {
        text: [
          `Assalam-o-Alaikum ${customerName || 'Customer'}!`,
          `Aap ka order *#${orderId}* (Total: *PKR ${totalPkr}*, City: ${city || 'Pakistan'}) receive ho gaya hai.`,
          '',
          'Quality check ke baad hamare branded parcel mein dispatch karne ke liye neeche *Confirm* dabayein:',
        ].join('\n'),
      },
      action: {
        buttons: [
          { type: 'reply', reply: { id: `CONFIRM_${orderId}`, title: 'Confirm Order' } },
          { type: 'reply', reply: { id: `CANCEL_${orderId}`, title: 'Cancel Order' } },
        ],
      },
    },
  };
}

function isOrderOwner(senderPhone, orderPhone) {
  const senderLast10 = normalizePhone(senderPhone).slice(-10);
  const orderLast10 = normalizePhone(orderPhone).slice(-10);
  return senderLast10.length === 10 && orderLast10.length === 10 && senderLast10 === orderLast10;
}

export function handleIncomingMessage({ from, text = '', buttonId = '', orderStore, brandName }) {
  const input = (buttonId || text).trim().toLowerCase();

  if (input.startsWith('confirm_')) {
    const orderId = (buttonId || text).trim().slice('confirm_'.length);
    const existing = orderStore.readAll().find((o) => String(o.orderId) === String(orderId));
    if (!existing) {
      return `Order *#${orderId}* nahi mila.`;
    }
    if (!isOrderOwner(from, existing.phone)) {
      return '⚠️ Ye order aapke number se registered nahi hai, isay confirm nahi kiya ja sakta.';
    }
    const updated = orderStore.upsertOrder({ orderId, phone: existing.phone, status: 'CONFIRMED' });
    return `Shukriya! Aap ka order *#${updated.orderId}* confirm ho gaya hai. Quality check aur branded packing ke baad jald dispatch kar diya jayega.`;
  }

  if (input.startsWith('cancel_')) {
    const orderId = (buttonId || text).trim().slice('cancel_'.length);
    const existing = orderStore.readAll().find((o) => String(o.orderId) === String(orderId));
    if (!existing) {
      return `Order *#${orderId}* nahi mila.`;
    }
    if (!isOrderOwner(from, existing.phone)) {
      return '⚠️ Ye order aapke number se registered nahi hai, isay cancel nahi kiya ja sakta.';
    }
    const updated = orderStore.upsertOrder({ orderId, phone: existing.phone, status: 'CANCELLED' });
    return `Aap ka order *#${updated.orderId}* cancel kar diya gaya hai. Agar kisi madad ki zaroorat ho toh yahan message karein.`;
  }

  if (input === 'yes' || input === 'confirm') {
    const updated = orderStore.updateLatestByPhone(from, 'CONFIRMED');
    if (updated) {
      return `Shukriya! Aap ka order *#${updated.orderId}* confirm ho gaya hai.`;
    }
  }

  if (input === '1' || input.includes('collection') || input.includes('catalog') || input.includes('suit')) {
    return buildCatalogMessage();
  }

  if (input === '2' || input.includes('fabric') || input.includes('cutting') || input.includes('quality')) {
    return [
      '*Fabric & Quality Guarantee:*',
      '• Faisalabad mill-grade Lawn, Cotton aur Khaddar (har design pehle sample test hota hai).',
      '• Poori cutting (2.5m shirt, 2.5m dupatta, 2.5m trouser).',
      '• Har parcel branded mailer aur care card ke saath aata hai.',
    ].join('\n');
  }

  if (input === '3' || input.includes('delivery') || input.includes('cod') || input.includes('charges')) {
    return [
      '*Delivery & Payment Info (Pure Pakistan):*',
      '• Cash on Delivery (COD): PKR 200 (TCS / PostEx / Trax).',
      '• Advance Payment (JazzCash / EasyPaisa / Bank): *FREE Delivery*.',
      '• Delivery Time: 2–4 working days.',
      '• 7-Day Easy Exchange Policy agar fabric mein koi masla ho.',
    ].join('\n');
  }

  if (input === '4' || input.includes('support') || input.includes('order')) {
    return 'Apna *Order Number* ya sawal yahan likhein, hamari team aapko jald reply karegi.';
  }

  return buildMainMenuMessage(brandName);
}
