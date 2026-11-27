import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "public", "images");
fs.mkdirSync(dir, { recursive: true });

const makeSvg = (title, subtitle, bg, fg, accent, w = 800, h = 1050) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${bg}"/>
  <rect x="36" y="36" width="${w - 72}" height="${h - 72}" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.65"/>
  <path d="M${w / 2 - 90} ${h / 2 - 120} Q${w / 2} ${h / 2 - 210} ${w / 2 + 90} ${h / 2 - 120} L${w / 2 + 110} ${h / 2 + 140} L${w / 2 - 110} ${h / 2 + 140} Z" fill="${accent}" opacity="0.18"/>
  <text x="${w / 2}" y="${h / 2 - 10}" text-anchor="middle" font-family="Georgia, serif" font-size="38" letter-spacing="8" fill="${fg}">AURIVA</text>
  <text x="${w / 2}" y="${h / 2 + 38}" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="${fg}" opacity="0.88">${title}</text>
  <text x="${w / 2}" y="${h / 2 + 76}" text-anchor="middle" font-family="sans-serif" font-size="14" letter-spacing="3" fill="${fg}" opacity="0.6">${subtitle.toUpperCase()}</text>
</svg>`;

const items = [
  ["hero-editorial.svg", "Elegance in Every Thread", "Pakistani Unstitched Edit", "#F1E9DC", "#302720", "#A39482", 1400, 900],
  ["story-editorial.svg", "Woven in Tradition", "Crafted in Pakistan", "#EAE0D0", "#302720", "#8C9583", 900, 1100],
  ["campaign-editorial.svg", "Your Style. Your AURIVA.", "Seasonal Unstitched", "#302720", "#F8F5EF", "#D8C5A5", 1400, 750],
  ["cat-3piece.svg", "3 Piece Suits", "Shirt · Trouser · Dupatta", "#F1E9DC", "#302720", "#D8C5A5"],
  ["cat-2piece.svg", "2 Piece Suits", "Shirt · Trouser", "#EAE3D5", "#302720", "#A39482"],
  ["cat-lawn.svg", "Lawn Collection", "Pure Breathable Lawn", "#EDF0EA", "#302720", "#8C9583"],
  ["cat-premium.svg", "Premium Collection", "Embroidered & Jacquard", "#EFE6D8", "#302720", "#C5A87E"],
  ["cat-new.svg", "New Arrivals", "Latest Season Drop", "#F5EFE6", "#302720", "#A39482"],
  ["cat-best.svg", "Best Sellers", "Signature Favorites", "#E9E1D4", "#302720", "#8C9583"],
  ["prod-mahoor-1.svg", "Mahoor Ivory Lawn", "3-Piece Unstitched", "#F6F1E7", "#302720", "#8C9583"],
  ["prod-mahoor-2.svg", "Mahoor Fabric Detail", "Chiffon Dupatta & Threadwork", "#EDE7DA", "#302720", "#8C9583"],
  ["prod-zoya-1.svg", "Zoya Champagne Jacquard", "3-Piece Festive", "#F2E9DA", "#302720", "#C5A87E"],
  ["prod-zoya-2.svg", "Zoya Organza Dupatta", "Woven Zari Border", "#EAE0CE", "#302720", "#C5A87E"],
  ["prod-mehr-1.svg", "Mehr Sage Lawn", "3-Piece Printed", "#E7ECE4", "#302720", "#8C9583"],
  ["prod-mehr-2.svg", "Mehr Voile Dupatta", "Botanical Print", "#DFE6DB", "#302720", "#8C9583"],
  ["prod-noor-1.svg", "Noor Espresso Cotton", "2-Piece Minimalist", "#E8E0D8", "#302720", "#A39482"],
  ["prod-noor-2.svg", "Noor Combed Cotton", "Tonal Sleeve Motif", "#DFD5CA", "#302720", "#A39482"],
  ["prod-ayra-1.svg", "Ayra Taupe Chiffon", "3-Piece Festive", "#ECE4DB", "#302720", "#A39482"],
  ["prod-ayra-2.svg", "Ayra Resham Work", "Raw Silk Trouser", "#E3D9CE", "#302720", "#A39482"],
  ["prod-sana-1.svg", "Sana Soft Cream", "2-Piece Lawn", "#F7F2E9", "#302720", "#D8C5A5"],
  ["prod-sana-2.svg", "Sana Border Print", "Cambric Trouser", "#EFE8DC", "#302720", "#D8C5A5"],
  ["prod-hira-1.svg", "Hira Sand Cambric", "3-Piece Embroidered", "#F0E6D6", "#302720", "#A39482"],
  ["prod-hira-2.svg", "Hira Silk-Blend Dupatta", "Heritage Stripe", "#E8DCC9", "#302720", "#A39482"],
  ["prod-farah-1.svg", "Farah Ivory Silk-Lawn", "3-Piece Luxury", "#F5EFE4", "#302720", "#C5A87E"],
  ["prod-farah-2.svg", "Farah Jacquard Dupatta", "Champagne Threadwork", "#ECE3D3", "#302720", "#C5A87E"],
  ["ig-1.svg", "Styled with AURIVA", "Faisalabad · Lahore", "#F1E9DC", "#302720", "#D8C5A5", 800, 800],
  ["ig-2.svg", "Styled with AURIVA", "Islamabad · Rawalpindi", "#EAE3D5", "#302720", "#8C9583", 800, 800],
  ["ig-3.svg", "Styled with AURIVA", "Karachi Edit", "#EFE6D8", "#302720", "#A39482", 800, 800],
  ["ig-4.svg", "Styled with AURIVA", "Unstitched Luxury", "#E8ECE4", "#302720", "#8C9583", 800, 800],
];

for (const [file, ...rest] of items) {
  fs.writeFileSync(path.join(dir, file), makeSvg(...rest), "utf8");
}
console.log("Generated", items.length, "SVG images");
