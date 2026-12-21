import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Test deploy ke liye default config hai: ISR cache abhi kisi R2/KV bucket
// mein save nahi hota, is liye revalidate wale pages har request par dobara
// render ho sakte hain. Site theek chal jaye to production ke liye R2
// incremental cache lagana behtar hoga (guide mein note hai).
export default defineCloudflareConfig();
