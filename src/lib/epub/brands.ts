export type BrandId =
  | "walda-coaching"
  | "walda-zakelijk"
  | "mediation-bureau-noord"
  | "vertrouwenspersoon-noord";

/** Label settings remembered by the EPUB tool (bidbook / Instellingen e-books). */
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
  /** Official slogan — title page + colophon */
  slogan: string;
  /** @deprecated use slogan */
  tagline: string;
  website: string;
  email: string;
  /** Empty = ask in the EPUB UI */
  phone: string;
  addressStreet: string;
  addressPostalCode: string;
  addressCity: string;
  kvk: string;
  roleLine: string;
  defaultAuthor: string;
  since: string;
};

export const DEFAULT_AUTHOR = "Geert-Jan Walda";
export const SHARED_KVK = "80171648";
export const SHARED_DEDICATION =
  "Voor vakgenoten, geïnteresseerden, nieuwsgierigen en de lerende mens.";

/**
 * Brand accents from live sites where available:
 * - Walda Coaching (waldacoaching.nl Elementor kit): secondary #4692E5
 * - Mediation Bureau Noord (mediationbureaunoord.nl kit): #14878B / soft #EBF5F6
 * - Walda Zakelijk: purple direction
 * - Vertrouwenspersoon Noord: warm clay — distinct from blue/purple/teal
 *
 * Slogans and facts: decisions 2026-12-06 (standaardteksten v0.2).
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
    slogan: "Voor wie verder wil",
    tagline: "Voor wie verder wil",
    website: "https://waldacoaching.nl",
    email: "info@waldacoaching.nl",
    phone: "0528-522142",
    addressStreet: "",
    addressPostalCode: "",
    addressCity: "Hoogeveen",
    kvk: SHARED_KVK,
    roleLine:
      "Relatietherapeut, conflictprofessional en senior top level multidisciplinaire coach",
    defaultAuthor: DEFAULT_AUTHOR,
    since: "2006",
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
    slogan: "Voor wie vooruit wil",
    tagline: "Voor wie vooruit wil",
    website: "https://waldazakelijk.nl",
    email: "info@waldazakelijk.nl",
    phone: "",
    addressStreet: "",
    addressPostalCode: "",
    addressCity: "Hoogeveen",
    kvk: SHARED_KVK,
    roleLine:
      "Coach, trainer, conflictadviseur, conflictprofessional en senior top level coach",
    defaultAuthor: DEFAULT_AUTHOR,
    since: "2006",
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
    slogan: "Voor wie er samen uit wil komen",
    tagline: "Voor wie er samen uit wil komen",
    website: "https://mediationbureaunoord.nl",
    email: "info@mediationbureaunoord.nl",
    phone: "",
    addressStreet: "",
    addressPostalCode: "",
    addressCity: "Hoogeveen",
    kvk: SHARED_KVK,
    roleLine: "Mediator en conflictprofessional",
    defaultAuthor: DEFAULT_AUTHOR,
    since: "2016",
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
    slogan: "Voor wie gehoord wil worden",
    tagline: "Voor wie gehoord wil worden",
    website: "https://vertrouwenspersoonnoord.nl",
    email: "info@vertrouwenspersoonnoord.nl",
    phone: "",
    addressStreet: "",
    addressPostalCode: "",
    addressCity: "Hoogeveen",
    kvk: SHARED_KVK,
    roleLine: "Externe vertrouwenspersoon",
    defaultAuthor: DEFAULT_AUTHOR,
    since: "2018",
  },
};

export const BRAND_LIST = Object.values(BRANDS);

export function getBrand(id: BrandId | string | undefined): BrandTheme {
  if (id && id in BRANDS) return BRANDS[id as BrandId];
  return BRANDS["walda-coaching"];
}

export function mergeBrandSettings(
  brandId: BrandId,
  overrides?: Partial<
    Pick<
      BrandTheme,
      | "website"
      | "email"
      | "phone"
      | "addressStreet"
      | "addressPostalCode"
      | "addressCity"
      | "kvk"
    >
  >,
): BrandTheme {
  const base = getBrand(brandId);
  if (!overrides) return base;
  return { ...base, ...overrides };
}

/** Publication number suggestion, e.g. WC-EB-2026-001 */
export function suggestPublicationId(
  brand: BrandTheme,
  year = new Date().getFullYear(),
  sequence = 1,
): string {
  const seq = String(sequence).padStart(3, "0");
  return `${brand.shortName}-EB-${year}-${seq}`;
}

/** Simple fixed SVG logo per brand (embedded in every EPUB). */
export function brandLogoSvg(brand: BrandTheme): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96" viewBox="0 0 320 96" role="img" aria-label="${brand.name}">
  <rect x="0" y="0" width="96" height="96" rx="10" fill="${brand.accentSoft}"/>
  <rect x="8" y="8" width="80" height="80" rx="8" fill="${brand.accent}" opacity="0.92"/>
  <text x="48" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#ffffff">${brand.logoMark}</text>
  <text x="118" y="44" font-family="Georgia, serif" font-size="20" font-weight="700" fill="${brand.ink}">${escapeSvg(brand.name)}</text>
  <text x="118" y="70" font-family="Georgia, serif" font-size="12" fill="${brand.accent}">${escapeSvg(brand.slogan)}</text>
</svg>`;
}

function escapeSvg(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
