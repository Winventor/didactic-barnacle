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
  website: string;
};

/**
 * Brand accents from live sites where available:
 * - Walda Coaching (waldacoaching.nl Elementor kit): secondary #4692E5
 * - Mediation Bureau Noord (mediationbureaunoord.nl kit): #14878B / soft #EBF5F6
 * - Walda Zakelijk: purple direction (no public kit yet)
 * - Vertrouwenspersoon Noord: warm clay — distinct from blue/purple/teal
 */
export const BRANDS: Record<BrandId, BrandTheme> = {
  "walda-coaching": {
    id: "walda-coaching",
    name: "Walda Coaching",
    shortName: "WC",
    accent: "#4692E5",
    accentSoft: "#EAF3FC",
    ink: "#494949",
    paper: "#FCFCFC",
    rule: "#D5E4F5",
    logoMark: "WC",
    tagline: "Persoonlijke groei en begeleiding",
    website: "https://waldacoaching.nl",
  },
  "walda-zakelijk": {
    id: "walda-zakelijk",
    name: "Walda Zakelijk",
    shortName: "WZ",
    accent: "#6E5A8C",
    accentSoft: "#F1EDF5",
    ink: "#3D3648",
    paper: "#FCFBFD",
    rule: "#DDD5E6",
    logoMark: "WZ",
    tagline: "Zakelijke ontwikkeling en leiderschap",
    website: "https://waldacoaching.nl",
  },
  "mediation-bureau-noord": {
    id: "mediation-bureau-noord",
    name: "Mediation Bureau Noord",
    shortName: "MBN",
    accent: "#14878B",
    accentSoft: "#EBF5F6",
    ink: "#494949",
    paper: "#FBFCFA",
    rule: "#CDE3E4",
    logoMark: "MBN",
    tagline: "Conflictbemiddeling met rust en helderheid",
    website: "https://mediationbureaunoord.nl",
  },
  "vertrouwenspersoon-noord": {
    id: "vertrouwenspersoon-noord",
    name: "Vertrouwenspersoon Noord",
    shortName: "VPN",
    accent: "#9B6B54",
    accentSoft: "#F6EEE9",
    ink: "#43352F",
    paper: "#FCFAF8",
    rule: "#E6D7CE",
    logoMark: "VPN",
    tagline: "Vertrouwelijke steun en integriteit",
    website: "https://waldacoaching.nl",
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
