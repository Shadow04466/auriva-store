# Faisalabad Unstitched Clothing — WhatsApp Bot & Store Integration

Yeh project aap ke **female unstitched clothing brand** ke liye tayyar kiya gaya hai. Is mein **WhatsApp Business Cloud API Bot** aur **Shopify + WooCommerce COD Order Confirmation** dono built-in hain.

## 1. Local Chalane ka Tareeqa
```powershell
cd "d:\Business\Clothing Brand\whatsapp-bot"
npm test
npm start
```
Server `http://localhost:3000` par chal jayega.

## 2. Endpoints
* `GET /health` — Server status check
* `GET /orders` — Tamam orders aur unka `CONFIRMED` / `CANCELLED` / `PENDING_CONFIRMATION` status
* `GET & POST /webhook/whatsapp` — Meta WhatsApp Cloud API webhook (Catalog, Fabric Details, COD Info, aur Order Confirmation buttons)
* `POST /webhook/shopify/order` — Shopify `Order creation` webhook
* `POST /webhook/woocommerce/order` — WooCommerce `Order created` webhook

## 3. Shopify vs WooCommerce Connect Karne ka Tareeqa
* **Shopify:** `Settings → Notifications → Webhooks → Create webhook` → Event: `Order creation`, URL: `https://<your-domain>/webhook/shopify/order`
* **WooCommerce:** `WooCommerce → Settings → Advanced → Webhooks → Add webhook` → Topic: `Order created`, Delivery URL: `https://<your-domain>/webhook/woocommerce/order`

## 4. Meta WhatsApp Cloud API Setup
1. Meta Developer Portal par WhatsApp app banayein.
2. `.env` mein `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, aur `WHATSAPP_VERIFY_TOKEN` set karein.
3. Webhook URL `https://<your-domain>/webhook/whatsapp` verify karwayein (testing ke liye `ngrok` ya Cloudflare Tunnel use kar sakte hain).
