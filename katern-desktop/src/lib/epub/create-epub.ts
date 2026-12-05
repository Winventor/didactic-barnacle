import JSZip from "jszip";
import {
  parseChapters,
  type EpubChapter,
  type EpubFormat,
} from "./parse-chapters";
import { escapeXml, slugify } from "./xml";

export type CreateEpubInput = {
  title: string;
  author?: string;
  language?: string;
  text: string;
  format?: EpubFormat;
};

const STYLESHEET = `body {
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.65;
  margin: 1.2em;
  color: #1a1a1a;
}
h1 {
  font-size: 1.6em;
  margin: 0 0 0.85em;
  line-height: 1.25;
}
h2 {
  font-size: 1.3em;
  margin: 1.4em 0 0.55em;
  line-height: 1.3;
}
h3 {
  font-size: 1.12em;
  margin: 1.2em 0 0.45em;
  line-height: 1.35;
}
p {
  margin: 0 0 0.9em;
  text-indent: 0;
}
ul, ol {
  margin: 0 0 0.9em 1.2em;
  padding: 0;
}
ul {
  list-style-type: disc;
}
ol {
  list-style-type: decimal;
}
li {
  margin: 0 0 0.35em;
}
blockquote {
  margin: 0 0 0.9em;
  padding: 0.15em 0 0.15em 0.9em;
  border-left: 3px solid #bbb;
  color: #333;
  font-style: italic;
}
pre {
  margin: 0 0 0.9em;
  padding: 0.75em 0.9em;
  background: #f3f3f3;
  border: 1px solid #ddd;
  overflow-x: auto;
  font-size: 0.92em;
  line-height: 1.45;
  white-space: pre-wrap;
}
code {
  font-family: "Courier New", Courier, monospace;
  font-size: 0.92em;
}
pre code {
  font-size: 1em;
}
a {
  color: #0b5f4b;
  text-decoration: underline;
}
hr {
  border: none;
  border-top: 1px solid #ccc;
  margin: 1.4em 0;
}
strong {
  font-weight: bold;
}
em {
  font-style: italic;
}
table {
  border-collapse: collapse;
  margin: 0 0 0.9em;
  width: 100%;
}
th, td {
  border: 1px solid #ccc;
  padding: 0.35em 0.5em;
  text-align: left;
}
th {
  background: #f3f3f3;
}
img {
  max-width: 100%;
  height: auto;
}
nav#toc ol {
  list-style-type: none;
  margin: 0;
  padding: 0;
}
nav#toc > ol > li {
  margin: 0 0 0.65em;
}
nav#toc > ol > li > a {
  font-weight: bold;
  text-decoration: none;
  color: #0b5f4b;
}
nav#toc > ol > li > a:hover,
nav#toc > ol > li > a:focus {
  text-decoration: underline;
}
nav#toc ol ol {
  margin: 0.35em 0 0.2em 1.1em;
  list-style-type: none;
}
nav#toc ol ol a {
  font-weight: normal;
  text-decoration: none;
  color: #1a1a1a;
}
nav#toc ol ol a:hover,
nav#toc ol ol a:focus {
  text-decoration: underline;
  color: #0b5f4b;
}
`;

function chapterBodyOrPlaceholder(fragment: string): string {
  if (!fragment.trim()) {
    return "<p><em>(Geen tekst in dit hoofdstuk.)</em></p>";
  }
  // Do not indent lines: that would corrupt <pre><code> content.
  return fragment.trim();
}

function buildChapterXhtml(
  bookTitle: string,
  chapter: EpubChapter,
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
<body>
  <section id="${escapeXml(chapter.id)}">
    <h1 id="${escapeXml(chapter.id)}-title">${escapeXml(chapter.title || chapter.id)}</h1>
${body}
  </section>
</body>
</html>
`;
}

export function buildNav(chapters: EpubChapter[]): string {
  const items = chapters
    .map((chapter) => {
      const href = `${chapter.id}.xhtml`;
      // Chapter links open the chapter file (the relevant text). Section links
      // use in-file anchors for ## headings inside that chapter.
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

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="nl" lang="nl">
<head>
  <meta charset="UTF-8" />
  <title>Inhoudsopgave</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Inhoudsopgave</h1>
    <ol>
${items}
    </ol>
  </nav>
</body>
</html>
`;
}

function buildPackage(
  title: string,
  author: string,
  language: string,
  bookId: string,
  chapters: EpubChapter[],
  modified: string,
): string {
  const manifestChapters = chapters
    .map(
      (chapter) =>
        `    <item id="${escapeXml(chapter.id)}" href="${escapeXml(chapter.id)}.xhtml" media-type="application/xhtml+xml" />`,
    )
    .join("\n");

  const spineChapters = chapters
    .map((chapter) => `    <itemref idref="${escapeXml(chapter.id)}" />`)
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="book-id" version="3.0" xml:lang="${escapeXml(language)}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="book-id">${escapeXml(bookId)}</dc:identifier>
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:creator>${escapeXml(author)}</dc:creator>
    <dc:language>${escapeXml(language)}</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />
    <item id="css" href="styles.css" media-type="text/css" />
${manifestChapters}
  </manifest>
  <spine>
    <itemref idref="nav" />
${spineChapters}
  </spine>
</package>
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

export function normalizeEpubInput(input: CreateEpubInput): {
  title: string;
  author: string;
  language: string;
  format: EpubFormat;
  chapters: EpubChapter[];
} {
  const title = input.title.trim() || "Zonder titel";
  const author = (input.author ?? "").trim() || "Onbekende auteur";
  const language = (input.language ?? "nl").trim() || "nl";
  const format: EpubFormat = input.format === "markdown" ? "markdown" : "plain";
  const chapters = parseChapters(input.text, title, format);
  return { title, author, language, format, chapters };
}

/** Build a valid EPUB 3 blob from title/author/text. */
export async function createEpubBlob(input: CreateEpubInput): Promise<Blob> {
  const { title, author, language, chapters } = normalizeEpubInput(input);
  const zip = new JSZip();
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const bookId = `urn:uuid:${crypto.randomUUID()}`;

  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.folder("META-INF")!.file("container.xml", buildContainer());

  const epub = zip.folder("EPUB")!;
  epub.file("styles.css", STYLESHEET);
  epub.file("nav.xhtml", buildNav(chapters));
  epub.file(
    "package.opf",
    buildPackage(title, author, language, bookId, chapters, modified),
  );

  chapters.forEach((chapter) => {
    epub.file(`${chapter.id}.xhtml`, buildChapterXhtml(title, chapter));
  });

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

export type { EpubChapter, EpubFormat };
