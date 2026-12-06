import type { BrandId } from "./brands";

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
    label: "Opdracht",
    description: "Opdracht gegeven door de handelsnaam (standaardtekst, aanpasbaar).",
    placeholder: "Dit boek is tot stand gekomen in opdracht van …",
  },
  {
    id: "foreword",
    label: "Voorwoord",
    description: "Inleidende tekst vóór de hoofdstukken.",
    placeholder: "Voor je ligt …",
  },
  {
    id: "afterword",
    label: "Nawoord",
    description: "Afsluitende reflectie na de hoofdstukken.",
    placeholder: "Je bent aan het einde gekomen …",
  },
  {
    id: "aboutAuthor",
    label: "Over de auteur",
    description: "Korte biografie of praktijkintroductie.",
    placeholder: "… schrijft en werkt vanuit …",
  },
  {
    id: "furtherReading",
    label: "Verder lezen / bronnen",
    description: "Aanbevolen literatuur, links of bronnen.",
    placeholder: "- Website …\n- Gerelateerde thema’s …",
  },
  {
    id: "acknowledgements",
    label: "Dankwoord",
    description: "Dank aan meelezers, collega’s of opdrachtgevers.",
    placeholder: "Met dank aan …",
  },
  {
    id: "colophon",
    label: "Colofon",
    description: "Uitgavegegevens, merk en eventuele disclaimer.",
    placeholder: "Titel: …\nAuteur: …\nOpdrachtgever / handelsnaam: …",
  },
];

export type CoverImageInput = {
  bytes: Uint8Array;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  extension: "jpg" | "png" | "webp";
};

export type EpubExtras = {
  brandId: BrandId;
  category: string;
  /** Short pitch: why this book matters / for whom */
  blurb: string;
  /** Concrete takeaways for the reader */
  whatYouGet: string;
  /** Optional cover; otherwise a brand cover is generated */
  coverImage?: CoverImageInput | null;
  enabledSections: OptionalSectionId[];
  sectionTexts: Partial<Record<OptionalSectionId, string>>;
};

export const DEFAULT_EXTRAS: EpubExtras = {
  brandId: "walda-coaching",
  category: "Persoonlijke ontwikkeling",
  blurb: "",
  whatYouGet: "",
  coverImage: null,
  enabledSections: OPTIONAL_SECTIONS.map((section) => section.id),
  sectionTexts: {},
};
