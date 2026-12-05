import JSZip from "jszip";
import { parseChapters, type EpubChapter } from "./parse-chapters";
import { escapeXml, slugify } from "./xml";

export type CreateEpubInput = {
  title: string;
  author?: string;
  language?: string;
  text: string;
};

const STYLESHEET = `body {
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.6;
  margin: 1.2em;
  color: #1a1a1a;
}
h1 {
  font-size: 1.6em;
  margin: 0 0 1em;
  line-height: 1.25;
}
p {
  margin: 0 0 0.9em;
  text-indent: 0;
}
.author {
  font-style: italic;
  color: #444;
}
`;

function buildChapterXhtml(
  bookTitle: string,
  chapter: EpubChapter,
  index: number,
): string {
  const body =
    chapter.paragraphs.length > 0
      ? chapter.paragraphs
          .map((p) => `    <p>${escapeXml(p)}</p>`)
          .join("\n")
      : "    <p><em>(Geen tekst in dit hoofdstuk.)</em></p>";

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="nl" lang="nl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(chapter.title || bookTitle)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
  <section id="chapter-${String(index + 1).padStart(3, "0")}">
    <h1>${escapeXml(chapter.title || `Hoofdstuk ${index + 1}`)}</h1>
${body}
  </section>
</body>
</html>
`;
}

function buildNav(chapters: EpubChapter[]): string {
  const items = chapters
    .map(
      (chapter, index) =>
        `      <li><a href="chapter-${String(index + 1).padStart(3, "0")}.xhtml">${escapeXml(chapter.title)}</a></li>`,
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
      (_, index) =>
        `    <item id="chapter-${String(index + 1).padStart(3, "0")}" href="chapter-${String(index + 1).padStart(3, "0")}.xhtml" media-type="application/xhtml+xml" />`,
    )
    .join("\n");

  const spine = chapters
    .map(
      (_, index) =>
        `    <itemref idref="chapter-${String(index + 1).padStart(3, "0")}" />`,
    )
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
${spine}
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
  chapters: EpubChapter[];
} {
  const title = input.title.trim() || "Zonder titel";
  const author = (input.author ?? "").trim() || "Onbekende auteur";
  const language = (input.language ?? "nl").trim() || "nl";
  const chapters = parseChapters(input.text, title);
  return { title, author, language, chapters };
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

  chapters.forEach((chapter, index) => {
    const name = `chapter-${String(index + 1).padStart(3, "0")}.xhtml`;
    epub.file(name, buildChapterXhtml(title, chapter, index));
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

export type { EpubChapter };
