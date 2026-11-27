import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About AURIVA",
  description: "Discover AURIVA — Pakistani women's unstitched fashion rooted in tradition and designed for modern elegance.",
};

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <p className="text-[11px] tracking-[0.24em] uppercase text-[#A39482] mb-3">Our Story</p>
      <h1 className="font-serif-luxury text-4xl sm:text-5xl text-[#302720] mb-8">
        Elegance, Woven in Tradition.
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center mb-12">
        <img
          src="/images/story-editorial.svg"
          alt="AURIVA Pakistani Heritage"
          className="w-full aspect-[4/5] object-cover bg-[#F1E9DC]"
        />
        <div className="space-y-5 text-sm sm:text-base text-[#302720]/85 leading-relaxed">
          <p>
            Born in Faisalabad — the textile heart of Pakistan — <strong>AURIVA</strong> was founded with a clear purpose: to bring refined, quality-checked unstitched Pakistani fashion directly to women who value understated luxury.
          </p>
          <p>
            Every 2-piece and 3-piece ensemble undergoes careful fabric inspection before it reaches your wardrobe. From breathable 90/70 summer lawn to textured cotton jacquard and festive chiffon, we prioritize authentic craftsmanship, generous fabric cutting, and timeless palettes.
          </p>
          <p>
            Whether you are in Faisalabad, Lahore, Islamabad, Rawalpindi, Karachi, or anywhere across Pakistan, AURIVA delivers thoughtfully packaged unstitched suits straight to your doorstep.
          </p>
          <Link
            href="/shop"
            className="inline-block mt-3 px-7 py-3 bg-[#302720] text-[#F8F5EF] text-xs tracking-[0.18em] uppercase"
          >
            Explore the Collection
          </Link>
        </div>
      </div>
    </div>
  );
}
