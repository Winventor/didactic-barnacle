import type { BrandTheme } from "./brands";
import type { EpubChapter } from "./parse-chapters";
import { escapeXml } from "./xml";
import type { OptionalSectionId } from "./options";

function shell(
  title: string,
  bodyClass: string,
  body: string,
): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="nl" lang="nl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body class="${bodyClass}">
${body}
</body>
</html>
`;
}

function brandBar(logoHref = "images/logo.svg"): string {
  return `  <div class="brand-bar"><img src="${escapeXml(logoHref)}" alt="Handelsnaam logo" /></div>`;
}

export function buildCoverPage(input: {
  title: string;
  author: string;
  brand: BrandTheme;
  category: string;
  hasCoverImage: boolean;
  coverHref?: string;
  logoHref?: string;
}): string {
  const logo = input.logoHref || "images/logo.svg";
  const media = input.hasCoverImage
    ? `  <div class="cover-wrap"><img class="cover" src="${escapeXml(input.coverHref || "images/cover.jpg")}" alt="Omslag van ${escapeXml(input.title)}" /></div>`
    : `  <div class="cover-fallback">
${brandBar(logo)}
    <p class="eyebrow">${escapeXml(input.brand.name)}</p>
    <p class="category-pill">${escapeXml(input.category || "Algemeen")}</p>
    <h1 class="cover-title">${escapeXml(input.title)}</h1>
    <p class="cover-author">${escapeXml(input.author)}</p>
    <p class="muted">${escapeXml(input.brand.slogan)}</p>
  </div>`;

  return shell("Omslag", "cover-page", media);
}

export function buildTitlePage(input: {
  title: string;
  author: string;
  brand: BrandTheme;
  category: string;
  subtitle?: string;
  logoHref?: string;
}): string {
  const subtitle = (input.subtitle ?? "").trim();
  const logo = input.logoHref || "images/logo.svg";
  const body = `${brandBar(logo)}
  <p class="eyebrow">${escapeXml(input.brand.name)}</p>
  <p class="category-pill">${escapeXml(input.category || "Algemeen")}</p>
  <div class="title-block">
    <h1>${escapeXml(input.title)}</h1>
${subtitle ? `    <p class="subtitle">${escapeXml(subtitle)}</p>\n` : ""}    <p>${escapeXml(input.author)}</p>
    <p class="role-line">${escapeXml(input.brand.roleLine)}</p>
    <p>Uitgegeven door ${escapeXml(input.brand.name)}</p>
    <p class="muted"><em>${escapeXml(input.brand.slogan)}</em></p>
  </div>`;
  return shell(input.title, "title-page", body);
}

export function buildAboutPage(input: {
  title: string;
  brand: BrandTheme;
  category: string;
  blurb: string;
  whatYouGet: string;
  logoHref?: string;
}): string {
  const blurb =
    input.blurb.trim() ||
    "Dit boek biedt inzicht en handvatten binnen de praktijk van " +
      input.brand.name +
      ".";
  const takeaways =
    input.whatYouGet.trim() ||
    "Na het lezen heb je meer overzicht, taal voor wat speelt, en concrete aanknopingspunten om verder te gaan.";

  const takeawayList = takeaways
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean)
    .map((line) => `    <li>${escapeXml(line)}</li>`)
    .join("\n");

  const logo = input.logoHref || "images/logo.svg";
  const body = `${brandBar(logo)}
  <p class="eyebrow">Vooraf</p>
  <h1>Is dit boek iets voor jou?</h1>
  <p class="category-pill">${escapeXml(input.category || "Algemeen")}</p>
  <div class="about-grid">
    <h2>Waarom dit boek</h2>
    <p>${escapeXml(blurb)}</p>
    <h2>Wat je krijgt</h2>
    <ul>
${takeawayList}
    </ul>
    <h2>Categorie</h2>
    <p>${escapeXml(input.category || "Algemeen")} · ${escapeXml(input.brand.name)}</p>
  </div>`;

  return shell("Over dit boek", "about-page", body);
}

export function buildSectionPage(input: {
  id: OptionalSectionId;
  title: string;
  text: string;
  bodyClass: "frontmatter" | "backmatter";
}): string {
  const paragraphs = input.text
    .trim()
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  const bodyContent =
    paragraphs.length > 0
      ? paragraphs
          .map((block) => {
            const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
            const asList = lines.every((l) => /^[-*•]/.test(l));
            if (asList) {
              return `  <ul>\n${lines
                .map((l) => `    <li>${escapeXml(l.replace(/^[-*•]\s*/, ""))}</li>`)
                .join("\n")}\n  </ul>`;
            }
            return `  <p>${escapeXml(lines.join(" "))}</p>`;
          })
          .join("\n")
      : "  <p class=\"muted\">(Nog geen tekst toegevoegd.)</p>";

  const body = `${brandBar()}
  <h1>${escapeXml(input.title)}</h1>
${bodyContent}`;

  return shell(input.title, input.bodyClass, body);
}

export function buildNav(input: {
  chapters: EpubChapter[];
  includeAbout: boolean;
  frontSections: { id: string; title: string; href: string }[];
  backSections: { id: string; title: string; href: string }[];
}): string {
  const front = [
    { href: "cover.xhtml", title: "Omslag" },
    { href: "title.xhtml", title: "Titelpagina" },
    ...(input.includeAbout
      ? [{ href: "about.xhtml", title: "Over dit boek" }]
      : []),
    ...input.frontSections.map((s) => ({ href: s.href, title: s.title })),
  ]
    .map(
      (item) =>
        `      <li><a href="${escapeXml(item.href)}">${escapeXml(item.title)}</a></li>`,
    )
    .join("\n");

  const chapterItems = input.chapters
    .map((chapter) => {
      const href = `${chapter.id}.xhtml`;
      const sectionItems = chapter.sections
        .filter((section) => section.level === 2)
        .map(
          (section) =>
            `        <li><a href="${href}#${escapeXml(section.id)}">${escapeXml(section.title)}</a></li>`,
        )
        .join("\n");
      const nested =
        sectionItems.length > 0
          ? `\n      <ol>\n${sectionItems}\n      </ol>`
          : "";
      return `      <li><a href="${href}">${escapeXml(chapter.title)}</a>${nested}</li>`;
    })
    .join("\n");

  const back = input.backSections
    .map(
      (item) =>
        `      <li><a href="${escapeXml(item.href)}">${escapeXml(item.title)}</a></li>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="nl" lang="nl">
<head>
  <meta charset="UTF-8" />
  <title>Inhoudsopgave</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body class="toc-page">
  <nav epub:type="toc" id="toc">
    <p class="eyebrow">Navigatie</p>
    <h1>Inhoudsopgave</h1>
    <ol>
${front}
${chapterItems}
${back}
    </ol>
  </nav>
</body>
</html>
`;
}

export const SECTION_TITLES: Record<OptionalSectionId, string> = {
  dedication: "Opdracht en dedicatie",
  foreword: "Voorwoord",
  afterword: "Nawoord",
  aboutAuthor: "Over de auteur",
  furtherReading: "Verder lezen",
  acknowledgements: "Dankwoord",
  colophon: "Colofon",
};

export const FRONT_SECTION_IDS: OptionalSectionId[] = [
  "dedication",
  "foreword",
];

export const BACK_SECTION_IDS: OptionalSectionId[] = [
  "afterword",
  "aboutAuthor",
  "furtherReading",
  "acknowledgements",
  "colophon",
];
