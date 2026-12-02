export type StoreThemeId =
  | "ivory-espresso"
  | "emerald-gold"
  | "obsidian-champagne"
  | "stitch-lookbook"
  | "stitch-dark";

export interface StoreThemeOption {
  id: StoreThemeId;
  name: string;
  subtitle: string;
  colors: {
    bg: string;
    surface: string;
    primary: string;
    accent: string;
  };
}

export const STORE_THEMES: StoreThemeOption[] = [
  {
    id: "ivory-espresso",
    name: "Ivory & Espresso",
    subtitle: "Classic AURIVA — Warm cream, champagne gold & rich espresso",
    colors: {
      bg: "#F8F5EF",
      surface: "#F1E9DC",
      primary: "#302720",
      accent: "#D8C5A5",
    },
  },
  {
    id: "stitch-lookbook",
    name: "Stitch Lookbook",
    subtitle: "Google Stitch — Porcelain ivory, Baskervville serif & deep ink",
    colors: {
      bg: "#FDF9F2",
      surface: "#F1EDE6",
      primary: "#16100C",
      accent: "#B89B6A",
    },
  },
  {
    id: "stitch-dark",
    name: "Stitch Dark Luxury",
    subtitle: "Google Stitch Dark — Charcoal obsidian, warm alabaster & gold",
    colors: {
      bg: "#141310",
      surface: "#20201C",
      primary: "#E6E2DB",
      accent: "#B89B6A",
    },
  },
  {
    id: "emerald-gold",
    name: "Royal Emerald & Gold",
    subtitle: "Festive Heritage — Soft ivory-mint, deep emerald & antique gold",
    colors: {
      bg: "#F7F8F5",
      surface: "#EBF0EC",
      primary: "#163026",
      accent: "#C9A86A",
    },
  },
  {
    id: "obsidian-champagne",
    name: "Obsidian & Champagne",
    subtitle: "Modern Editorial — Alabaster, warm stone & midnight obsidian",
    colors: {
      bg: "#F5F4F2",
      surface: "#EAE8E3",
      primary: "#161618",
      accent: "#C8AC76",
    },
  },
];
