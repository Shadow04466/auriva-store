import { normalizePhone } from './store.js';

export async function sendWhatsAppPayload(payload, config = {}) {
  const token = config.accessToken ?? process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = config.phoneNumberId ?? process.env.WHATSAPP_PHONE_NUMBER_ID;
  const version = config.apiVersion ?? process.env.WHATSAPP_API_VERSION ?? 'v21.0';

  if (!token || !phoneNumberId) {
    console.log('[DRY-RUN WhatsApp Send]', JSON.stringify(payload));
    return { dryRun: true, payload };
  }

  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(`WhatsApp API error ${response.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

export function buildTextPayload(to, body) {
  return {
    messaging_product: 'whatsapp',
    to: normalizePhone(to),
    type: 'text',
    text: { body },
  };
}
