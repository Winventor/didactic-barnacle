import JSZip from "jszip";
import {
  brandLogoSvg,
  DEFAULT_AUTHOR,
  mergeBrandSettings,
  type BrandId,
} from "./brands";
import {
  BACK_SECTION_IDS,
  FRONT_SECTION_IDS,
  SECTION_TITLES,
  buildAboutPage,
  buildCoverPage,
  buildNav,
  buildSectionPage,
  buildTitlePage,
} from "./front-matter";
import {
  DEFAULT_EXTRAS,
  type CoverImageInput,
  type EpubExtras,
  type LogoImageInput,
  type OptionalSectionId,
} from "./options";
import {
  parseChapters,
  type EpubChapter,
  type EpubFormat,
} from "./parse-chapters";
import { defaultSectionText } from "./section-defaults";
import { buildStylesheet } from "./stylesheet";
import { escapeXml, slugify } from "./xml";

function logoMedia(logo?: LogoImageInput | null): {
  href: string;
  mime: string;
  bytes: Uint8Array | string;
  isUpload: boolean;
} {
  if (logo?.bytes?.length) {
    return {
      href: `images/logo.${logo.extension}`,
      mime: logo.mimeType,
      bytes: logo.bytes,
      isUpload: true,
    };
  }
  return {
    href: "images/logo.svg",
    mime: "image/svg+xml",
    bytes: "",
    isUpload: false,
  };
}

function normalizeIsbn(raw: string): string {
  return raw.replace(/[^0-9Xx]/g, "").toUpperCase();
}

export type CreateEpubInput = {
  title: string;
  author?: string;
  language?: string;
  text: string;
  format?: EpubFormat;
  extras?: Partial<EpubExtras>;
};

function chapterBodyOrPlaceholder(fragment: string): string {
  if (!fragment.trim()) {
    return "<p><em>(Geen tekst in dit hoofdstuk.)</em></p>";
  }
  return fragment.trim();
}

function buildChapterXhtml(
  bookTitle: string,
  chapter: EpubChapter,
  index: number,
  total: number,
): string {
  const body = chapterBodyOrPlaceholder(chapter.bodyXhtml);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="nl" lang="nl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(chapter.title || bookTitle)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body class="chapter">
  <section id="${escapeXml(chapter.id)}">
    <p class="chapter-mark">Hoofdstuk ${index + 1} van ${total}</p>
    <h1 id="${escapeXml(chapter.id)}-title">${escapeXml(chapter.title || chapter.id)}</h1>
${body}
  </section>
</body>
</html>
`;
}

function buildContainer(): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml" />
  </rootfiles>
</container>
`;
}

function mergeExtras(partial?: Partial<EpubExtras>): EpubExtras {
  return {
    ...DEFAULT_EXTRAS,
    ...partial,
    enabledSections: partial?.enabledSections ?? DEFAULT_EXTRAS.enabledSections,
    sectionTexts: {
      ...DEFAULT_EXTRAS.sectionTexts,
      ...(partial?.sectionTexts ?? {}),
    },
    brandSettings: {
      ...DEFAULT_EXTRAS.brandSettings,
      ...(partial?.brandSettings ?? {}),
    },
  };
}

export function normalizeEpubInput(input: CreateEpubInput): {
  title: string;
  author: string;
  language: string;
  format: EpubFormat;
  chapters: EpubChapter[];
  extras: EpubExtras;
  brandId: BrandId;
} {
  const extras = mergeExtras(input.extras);
  const brand = mergeBrandSettings(extras.brandId, extras.brandSettings);
  const title = input.title.trim() || "Zonder titel";
  const author =
    (input.author ?? "").trim() || brand.defaultAuthor || DEFAULT_AUTHOR;
  const language = (input.language ?? "nl").trim() || "nl";
  const format: EpubFormat = input.format === "markdown" ? "markdown" : "plain";
  const chapters = parseChapters(input.text, title, format);
  return {
    title,
    author,
    language,
    format,
    chapters,
    extras,
    brandId: extras.brandId,
  };
}

function coverMedia(cover?: CoverImageInput | null): {
  hasCoverImage: boolean;
  href: string;
  mime: string;
  bytes?: Uint8Array;
} {
  if (!cover?.bytes?.length) {
    return { hasCoverImage: false, href: "", mime: "" };
  }
  return {
    hasCoverImage: true,
    href: `images/cover.${cover.extension}`,
    mime: cover.mimeType,
    bytes: cover.bytes,
  };
}

/** Build a valid EPUB 3 blob with fixed brand layout. */
export async function createEpubBlob(input: CreateEpubInput): Promise<Blob> {
  const { title, author, language, chapters, extras } =
    normalizeEpubInput(input);
  const brand = mergeBrandSettings(extras.brandId, extras.brandSettings);
  const zip = new JSZip();
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const bookId = `urn:uuid:${crypto.randomUUID()}`;
  const cover = coverMedia(extras.coverImage);
  const logo = logoMedia(extras.logoImage);
  const isbnRaw = (extras.isbn ?? "").trim();
  const isbnCompact = normalizeIsbn(isbnRaw);
  const sectionCtx = {
    brandId: extras.brandId,
    brand,
    title,
    author,
    year: extras.year,
    publicationId: extras.publicationId,
    version: extras.version,
    isbn: isbnRaw,
    includeCrisisHelpline: extras.includeCrisisHelpline,
    namesColleagues: extras.namesColleagues,
    namesThinkers: extras.namesThinkers,
    namesBook: extras.namesBook,
    extraThanks: extras.extraThanks,
  };

  const enabled = new Set(extras.enabledSections);
  const sectionText = (id: OptionalSectionId) => {
    const raw = (extras.sectionTexts[id] ?? "").trim();
    if (raw) return raw;
    return defaultSectionText(id, sectionCtx);
  };

  const frontSections = FRONT_SECTION_IDS.filter((id) => enabled.has(id))
    .map((id) => ({
      id,
      title: SECTION_TITLES[id],
      href: `${id}.xhtml`,
      text: sectionText(id),
      bodyClass: "frontmatter" as const,
    }))
    .filter((section) => section.text.trim().length > 0);

  const backSections = BACK_SECTION_IDS.filter((id) => enabled.has(id))
    .map((id) => ({
      id,
      title: SECTION_TITLES[id],
      href: `${id}.xhtml`,
      text: sectionText(id),
      bodyClass: "backmatter" as const,
    }))
    .filter((section) => section.text.trim().length > 0);

  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.folder("META-INF")!.file("container.xml", buildContainer());

  const epub = zip.folder("EPUB")!;
  const images = epub.folder("images")!;
  if (logo.isUpload && logo.bytes instanceof Uint8Array) {
    images.file(`logo.${extras.logoImage!.extension}`, logo.bytes);
  } else {
    images.file("logo.svg", brandLogoSvg(brand));
  }
  if (cover.hasCoverImage && cover.bytes) {
    images.file(`cover.${extras.coverImage!.extension}`, cover.bytes);
  }

  epub.file("styles.css", buildStylesheet(brand));
  epub.file(
    "cover.xhtml",
    buildCoverPage({
      title,
      author,
      brand,
      category: extras.category,
      hasCoverImage: cover.hasCoverImage,
      coverHref: cover.href,
      logoHref: logo.href,
    }),
  );
  epub.file(
    "title.xhtml",
    buildTitlePage({
      title,
      author,
      brand,
      category: extras.category,
      subtitle: extras.subtitle,
      logoHref: logo.href,
    }),
  );
  epub.file(
    "about.xhtml",
    buildAboutPage({
      title,
      brand,
      category: extras.category,
      blurb: extras.blurb,
      whatYouGet: extras.whatYouGet,
      logoHref: logo.href,
    }),
  );

  for (const section of [...frontSections, ...backSections]) {
    epub.file(
      section.href,
      buildSectionPage({
        id: section.id,
        title: section.title,
        text: section.text,
        bodyClass: section.bodyClass,
      }),
    );
  }

  epub.file(
    "nav.xhtml",
    buildNav({
      chapters,
      includeAbout: true,
      frontSections,
      backSections,
    }),
  );

  chapters.forEach((chapter, index) => {
    epub.file(
      `${chapter.id}.xhtml`,
      buildChapterXhtml(title, chapter, index, chapters.length),
    );
  });

  const manifestExtras = [
    `    <item id="cover-page" href="cover.xhtml" media-type="application/xhtml+xml" />`,
    `    <item id="title-page" href="title.xhtml" media-type="application/xhtml+xml" />`,
    `    <item id="about-page" href="about.xhtml" media-type="application/xhtml+xml" />`,
    ...frontSections.map(
      (s) =>
        `    <item id="${s.id}" href="${s.href}" media-type="application/xhtml+xml" />`,
    ),
    ...backSections.map(
      (s) =>
        `    <item id="${s.id}" href="${s.href}" media-type="application/xhtml+xml" />`,
    ),
    `    <item id="logo" href="${logo.href}" media-type="${logo.mime}" />`,
  ];

  if (cover.hasCoverImage) {
    manifestExtras.push(
      `    <item id="cover-image" href="${cover.href}" media-type="${cover.mime}" properties="cover-image" />`,
    );
  }

  const manifestChapters = chapters
    .map(
      (chapter) =>
        `    <item id="${escapeXml(chapter.id)}" href="${escapeXml(chapter.id)}.xhtml" media-type="application/xhtml+xml" />`,
    )
    .join("\n");

  const spine = [
    `    <itemref idref="cover-page" />`,
    `    <itemref idref="title-page" />`,
    `    <itemref idref="about-page" />`,
    ...frontSections.map((s) => `    <itemref idref="${s.id}" />`),
    `    <itemref idref="nav" />`,
    ...chapters.map((chapter) => `    <itemref idref="${escapeXml(chapter.id)}" />`),
    ...backSections.map((s) => `    <itemref idref="${s.id}" />`),
  ].join("\n");

  const isbnMeta = isbnCompact
    ? `\n    <dc:identifier id="isbn">urn:isbn:${escapeXml(isbnCompact)}</dc:identifier>`
    : "";

  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="book-id" version="3.0" xml:lang="${escapeXml(language)}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">${escapeXml(bookId)}</dc:identifier>${isbnMeta}
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:creator>${escapeXml(author)}</dc:creator>
    <dc:language>${escapeXml(language)}</dc:language>
    <dc:publisher>${escapeXml(brand.name)}</dc:publisher>
    <dc:subject>${escapeXml(extras.category || "Algemeen")}</dc:subject>
    <meta property="dcterms:modified">${modified}</meta>
    ${cover.hasCoverImage ? `<meta name="cover" content="cover-image" />` : ""}
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />
    <item id="css" href="styles.css" media-type="text/css" />
${manifestExtras.join("\n")}
${manifestChapters}
  </manifest>
  <spine>
${spine}
  </spine>
</package>
`;

  epub.file("package.opf", opf);

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/epub+zip",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });
}

export function suggestedFilename(title: string): string {
  return `${slugify(title)}.epub`;
}

export type {
  EpubChapter,
  EpubFormat,
  EpubExtras,
  BrandId,
  OptionalSectionId,
  CoverImageInput,
  LogoImageInput,
};
export {
  BRAND_LIST,
  DEFAULT_AUTHOR,
  getBrand,
  mergeBrandSettings,
  suggestPublicationId,
  SHARED_DEDICATION,
} from "./brands";
export {
  BOOK_CATEGORIES,
  CRISIS_CATEGORIES,
  OPTIONAL_SECTIONS,
  DEFAULT_EXTRAS,
} from "./options";
export {
  defaultSectionText,
  defaultSectionTexts,
  sectionTemplateText,
} from "./section-defaults";
// re-export buildNav for tests that import from create-epub historically
export { buildNav } from "./front-matter";
