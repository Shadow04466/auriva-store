# Zero-Cost Storefront (GitHub Pages + Firebase / WhatsApp)

Yeh static storefront **100% free** host hone ke liye banaya gaya hai (GitHub Pages ya Firebase Hosting par).

## Free Stack Overview
1. **Website Hosting:** GitHub Pages (Free + Custom Domain SSL) ya Firebase Hosting (Free).
2. **Product Photos:** GitHub repo ke `assets/` folder mein rakh sakte hain, ya Google Drive / Cloudinary free tier use kar sakte hain.
3. **Orders & Checkout:**
   - Customer website par **Cash on Delivery (COD)** form fill karta hai.
   - Order seedha aap ke **WhatsApp** par structured message ke taur par aata hai (`wa.me`) — **PKR 0 server cost**.
   - Optional: `config.js` mein `webhookUrl` (Google Sheets Apps Script ya `whatsapp-bot` server) ya `FIREBASE_CONFIG` de kar orders ko automatically save bhi kar sakte hain.

## GitHub Pages par Live Karne ka Tareeqa
1. GitHub par ek naya public/private repository banayein (e.g. `clothing-store`).
2. `storefront/` folder ki files ko repo ke root par push karein.
3. Repo `Settings → Pages → Source: Deploy from a branch (main)` select karein.
4. Custom domain lagane ke liye `Settings → Pages → Custom domain` mein apna `.pk` ya `.com` domain add karein aur DNS mein GitHub ke A-records / CNAME lagayein.
