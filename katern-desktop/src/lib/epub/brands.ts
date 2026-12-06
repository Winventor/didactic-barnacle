export type BrandId =
  | "walda-coaching"
  | "walda-zakelijk"
  | "mediation-bureau-noord"
  | "vertrouwenspersoon-noord";

export type BrandTheme = {
  id: BrandId;
  name: string;
  shortName: string;
  /** Soft, recognizable brand color used sparingly */
  accent: string;
  accentSoft: string;
  ink: string;
  paper: string;
  rule: string;
  logoMark: string;
  tagline: string;
};

/** Fixed house style per handelsnaam — recognizable, not flashy. */
export const BRANDS: Record<BrandId, BrandTheme> = {
  "walda-coaching": {
    id: "walda-coaching",
    name: "Walda Coaching",
    shortName: "WC",
    accent: "#5B8FB8",
    accentSoft: "#E8F1F7",
    ink: "#2C3A45",
    paper: "#FBFCFA",
    rule: "#C9D8E4",
    logoMark: "WC",
    tagline: "Persoonlijke groei en begeleiding",
  },
  "walda-zakelijk": {
    id: "walda-zakelijk",
    name: "Walda Zakelijk",
    shortName: "WZ",
    accent: "#5A6B7A",
    accentSoft: "#EEF1F4",
    ink: "#2A3138",
    paper: "#FAFBFC",
    rule: "#D0D6DC",
    logoMark: "WZ",
    tagline: "Zakelijke ontwikkeling en leiderschap",
  },
  "mediation-bureau-noord": {
    id: "mediation-bureau-noord",
    name: "Mediation Bureau Noord",
    shortName: "MBN",
    accent: "#6A8F7A",
    accentSoft: "#EAF2ED",
    ink: "#2F3B34",
    paper: "#FBFCFA",
    rule: "#CDD9D1",
    logoMark: "MBN",
    tagline: "Conflictbemiddeling met rust en helderheid",
  },
  "vertrouwenspersoon-noord": {
    id: "vertrouwenspersoon-noord",
    name: "Vertrouwenspersoon Noord",
    shortName: "VPN",
    accent: "#7A7E94",
    accentSoft: "#EEEFF4",
    ink: "#303240",
    paper: "#FBFAFC",
    rule: "#D2D3DC",
    logoMark: "VPN",
    tagline: "Vertrouwelijke steun en integriteit",
  },
};

export const BRAND_LIST = Object.values(BRANDS);

export function getBrand(id: BrandId | string | undefined): BrandTheme {
  if (id && id in BRANDS) return BRANDS[id as BrandId];
  return BRANDS["walda-coaching"];
}

/** Simple fixed SVG logo per brand (embedded in every EPUB). */
export function brandLogoSvg(brand: BrandTheme): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96" viewBox="0 0 320 96" role="img" aria-label="${brand.name}">
  <rect x="0" y="0" width="96" height="96" rx="10" fill="${brand.accentSoft}"/>
  <rect x="8" y="8" width="80" height="80" rx="8" fill="${brand.accent}" opacity="0.92"/>
  <text x="48" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#ffffff">${brand.logoMark}</text>
  <text x="118" y="44" font-family="Georgia, serif" font-size="20" font-weight="700" fill="${brand.ink}">${escapeSvg(brand.name)}</text>
  <text x="118" y="70" font-family="Georgia, serif" font-size="12" fill="${brand.accent}">${escapeSvg(brand.tagline)}</text>
</svg>`;
}

function escapeSvg(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
