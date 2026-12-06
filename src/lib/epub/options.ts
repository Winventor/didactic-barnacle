import { DEFAULT_AUTHOR, type BrandId } from "./brands";

/** Suggested book categories — user can also type a custom one. */
export const BOOK_CATEGORIES = [
  "Persoonlijke ontwikkeling",
  "Loopbaan & werk",
  "Leiderschap",
  "Stress & burn-out",
  "Relaties & communicatie",
  "Mediation & conflict",
  "Vertrouwen & integriteit",
  "Zakelijk advies",
  "Reflectie & essays",
  "Rouw & verlies",
  "Somberheid",
  "Overig",
] as const;

export type BookCategory = (typeof BOOK_CATEGORIES)[number] | string;

export type OptionalSectionId =
  | "colophon"
  | "dedication"
  | "foreword"
  | "afterword"
  | "aboutAuthor"
  | "furtherReading"
  | "acknowledgements";

export type OptionalSectionOption = {
  id: OptionalSectionId;
  label: string;
  description: string;
  placeholder: string;
};

/** Choosable front/back matter for every EPUB. */
export const OPTIONAL_SECTIONS: OptionalSectionOption[] = [
  {
    id: "dedication",
    label: "Opdracht en dedicatie",
    description:
      "Uitgegeven door de handelsnaam + vaste dedicatie (aanpasbaar).",
    placeholder: "Uitgegeven door …\n\nVoor vakgenoten …",
  },
  {
    id: "foreword",
    label: "Voorwoord",
    description: "Inleidende tekst vóór de hoofdstukken (toon per label).",
    placeholder: "Mensen komen bij ons …",
  },
  {
    id: "afterword",
    label: "Nawoord",
    description: "Afsluitende reflectie; optioneel hulpzin bij somberheid/rouw/burn-out.",
    placeholder: "Misschien herkent u …",
  },
  {
    id: "aboutAuthor",
    label: "Over de auteur",
    description: "Biografie met rolregel per handelsnaam.",
    placeholder: "Geert-Jan Walda is …",
  },
  {
    id: "furtherReading",
    label: "Verder lezen / bronnen",
    description:
      "Standaard leeg. Vul bij aanvang in, of herstel de labelsjabloon.",
    placeholder: "- Website …\n- Rijksoverheid.nl …",
  },
  {
    id: "acknowledgements",
    label: "Dankwoord",
    description: "Babette Walda bij naam; cliënten/melders anoniem.",
    placeholder: "Dank aan …",
  },
  {
    id: "colophon",
    label: "Colofon",
    description: "Copyright per handelsnaam, slogan, contact en publicatienummer.",
    placeholder: "Tekst: …\nUitgegeven door …",
  },
];

export type CoverImageInput = {
  bytes: Uint8Array;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  extension: "jpg" | "png" | "webp";
};

export type LogoImageInput = {
  bytes: Uint8Array;
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/svg+xml";
  extension: "jpg" | "png" | "webp" | "svg";
};

/** Overridable label settings (remembered until changed). */
export type BrandSettingsOverride = {
  website?: string;
  email?: string;
  phone?: string;
  addressStreet?: string;
  addressPostalCode?: string;
  addressCity?: string;
  kvk?: string;
};

export type EpubExtras = {
  brandId: BrandId;
  category: string;
  subtitle: string;
  /** Short pitch: why this book matters / for whom */
  blurb: string;
  /** Concrete takeaways for the reader */
  whatYouGet: string;
  /** Optional cover; otherwise a brand cover is generated */
  coverImage?: CoverImageInput | null;
  /** Optional label logo; otherwise a generated SVG placeholder */
  logoImage?: LogoImageInput | null;
  enabledSections: OptionalSectionId[];
  sectionTexts: Partial<Record<OptionalSectionId, string>>;
  /** Nawoord: 113/112 of huisarts/bedrijfsarts — alleen bij somberheid, rouw, burn-out */
  includeCrisisHelpline: boolean;
  /** Optional ISBN; empty by default, fill at start when needed */
  isbn: string;
  publicationId: string;
  version: string;
  year: string;
  brandSettings: BrandSettingsOverride;
  namesColleagues: string;
  namesThinkers: string;
  namesBook: string;
  extraThanks: string;
};

export const DEFAULT_EXTRAS: EpubExtras = {
  brandId: "walda-coaching",
  category: "Persoonlijke ontwikkeling",
  subtitle: "",
  blurb: "",
  whatYouGet: "",
  coverImage: null,
  logoImage: null,
  enabledSections: OPTIONAL_SECTIONS.map((section) => section.id),
  sectionTexts: {},
  includeCrisisHelpline: false,
  isbn: "",
  publicationId: "",
  version: "",
  year: String(new Date().getFullYear()),
  brandSettings: {},
  namesColleagues: "",
  namesThinkers: "",
  namesBook: "",
  extraThanks: "",
};

/** Categories that may include the crisis / burn-out helpline in the nawoord. */
export const CRISIS_CATEGORIES = [
  "Stress & burn-out",
  "Rouw & verlies",
  "Somberheid",
] as const;

export { DEFAULT_AUTHOR };
