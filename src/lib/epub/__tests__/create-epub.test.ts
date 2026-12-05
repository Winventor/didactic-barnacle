import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import {
  buildNav,
  createEpubBlob,
  normalizeEpubInput,
  suggestedFilename,
} from "../create-epub";
import { markdownToXhtml } from "../markdown-to-xhtml";
import { parseChapters } from "../parse-chapters";
import { escapeXml, slugify } from "../xml";

describe("parseChapters (plain)", () => {
  it("splits on markdown headings and blank lines", () => {
    const chapters = parseChapters(
      `# Eén

Eerste alinea.

Tweede alinea.

# Twee

Alleen dit.`,
      "Fallback",
      "plain",
    );

    expect(chapters).toHaveLength(2);
    expect(chapters[0].id).toBe("chapter-001");
    expect(chapters[0].title).toBe("Eén");
    expect(chapters[0].bodyXhtml).toContain("<p>Eerste alinea.</p>");
    expect(chapters[0].bodyXhtml).toContain("<p>Tweede alinea.</p>");
    expect(chapters[1].title).toBe("Twee");
    expect(chapters[1].bodyXhtml).toBe("<p>Alleen dit.</p>");
  });

  it("uses a single chapter without headings", () => {
    const chapters = parseChapters("Hallo wereld.\n\nNog een zin.", "Mijn boek");
    expect(chapters).toHaveLength(1);
    expect(chapters[0].title).toBe("Mijn boek");
    expect(chapters[0].bodyXhtml).toContain("<p>Hallo wereld.</p>");
    expect(chapters[0].bodyXhtml).toContain("<p>Nog een zin.</p>");
  });
});

describe("parseChapters (markdown)", () => {
  it("keeps markdown layout inside chapters and collects section ids", () => {
    const chapters = parseChapters(
      `# Start

Dit is **vet** en *cursief*.

## Subkop

- één
- twee

# Slot

Klaar.`,
      "Boek",
      "markdown",
    );

    expect(chapters).toHaveLength(2);
    expect(chapters[0].title).toBe("Start");
    expect(chapters[0].bodyXhtml).toContain("<strong>vet</strong>");
    expect(chapters[0].bodyXhtml).toContain("<em>cursief</em>");
    expect(chapters[0].bodyXhtml).toMatch(/<h2[^>]*id="/);
    expect(chapters[0].sections.some((section) => section.title === "Subkop")).toBe(
      true,
    );
    expect(chapters[0].bodyXhtml).toContain("<ul>");
    expect(chapters[0].bodyXhtml).toContain("<li>");
    expect(chapters[1].title).toBe("Slot");
  });
});

describe("markdownToXhtml", () => {
  it("emits xhtml-friendly tags and escapes raw html", () => {
    const html = markdownToXhtml(
      "Hallo <script>alert(1)</script> en een break  \nregel",
    );
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
  });

  it("renders links and blockquotes", () => {
    const html = markdownToXhtml("> citaat\n\n[Cursor](https://cursor.com)");
    expect(html).toContain("<blockquote>");
    expect(html).toContain('href="https://cursor.com"');
  });
});

describe("xml helpers", () => {
  it("escapes xml entities", () => {
    expect(escapeXml(`A & B <C> "D" 'E'`)).toBe(
      "A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;",
    );
  });

  it("slugifies titles", () => {
    expect(slugify("Mijn Boek!")).toBe("mijn-boek");
    expect(suggestedFilename("Café & Thee")).toBe("cafe-thee.epub");
  });
});

describe("createEpubBlob", () => {
  it("builds a zip with required EPUB files", async () => {
    const blob = await createEpubBlob({
      title: "Testboek",
      author: "Ada",
      language: "nl",
      text: `# Start

Eerste zin met <haakjes> & ampersand.

# Slot

Laatste zin.`,
    });

    expect(blob.type).toContain("epub");
    const zip = await JSZip.loadAsync(blob);
    expect(zip.file("mimetype")).toBeTruthy();
    expect(await zip.file("mimetype")!.async("string")).toBe(
      "application/epub+zip",
    );
    expect(zip.file("META-INF/container.xml")).toBeTruthy();
    expect(zip.file("EPUB/package.opf")).toBeTruthy();
    expect(zip.file("EPUB/nav.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/chapter-001.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/chapter-002.xhtml")).toBeTruthy();

    const chapter = await zip.file("EPUB/chapter-001.xhtml")!.async("string");
    expect(chapter).toContain("&lt;haakjes&gt;");
    expect(chapter).toContain("&amp;");
    expect(chapter).not.toContain("<haakjes>");
  });

  it("puts a clickable table of contents first in the spine", async () => {
    const blob = await createEpubBlob({
      title: "Met TOC",
      format: "markdown",
      text: `# Opening

Intro.

## Details

Meer tekst.

# Slot

Einde.`,
    });

    const zip = await JSZip.loadAsync(blob);
    const opf = await zip.file("EPUB/package.opf")!.async("string");
    const nav = await zip.file("EPUB/nav.xhtml")!.async("string");
    const chapter = await zip.file("EPUB/chapter-001.xhtml")!.async("string");

    expect(opf.indexOf('<itemref idref="nav" />')).toBeLessThan(
      opf.indexOf('<itemref idref="chapter-001" />'),
    );
    expect(nav).toContain("Inhoudsopgave");
    expect(nav).toContain('href="chapter-001.xhtml#chapter-001-title"');
    expect(nav).toContain('href="chapter-002.xhtml#chapter-002-title"');
    expect(nav).toMatch(/href="chapter-001\.xhtml#[^"]*details"/i);
    expect(chapter).toMatch(/<h2[^>]*id="[^"]*details"/i);
  });

  it("embeds markdown formatting in chapter xhtml", async () => {
    const blob = await createEpubBlob({
      title: "MD boek",
      format: "markdown",
      text: `# Opening

**Belangrijk** punt.

- alpha
- beta

\`\`\`
regel één
regel twee
\`\`\`
`,
    });

    const zip = await JSZip.loadAsync(blob);
    const chapter = await zip.file("EPUB/chapter-001.xhtml")!.async("string");
    const css = await zip.file("EPUB/styles.css")!.async("string");
    expect(chapter).toContain("<strong>Belangrijk</strong>");
    expect(chapter).toContain("<ul>");
    expect(css).toContain("blockquote");
    expect(chapter).toMatch(
      /<pre><code[^>]*>regel één\nregel twee\n?<\/code><\/pre>/,
    );
  });

  it("normalizes empty metadata", () => {
    const normalized = normalizeEpubInput({
      title: "  ",
      text: "Alleen tekst.",
    });
    expect(normalized.title).toBe("Zonder titel");
    expect(normalized.author).toBe("Onbekende auteur");
    expect(normalized.language).toBe("nl");
    expect(normalized.format).toBe("plain");
    expect(normalized.chapters).toHaveLength(1);
  });
});

describe("buildNav", () => {
  it("links chapters and nested h2 sections", () => {
    const chapters = parseChapters(
      `# Eén

## Paragraaf

Tekst.

# Twee

Slot.`,
      "Boek",
      "markdown",
    );
    const nav = buildNav(chapters);
    expect(nav).toContain('href="chapter-001.xhtml#chapter-001-title"');
    expect(nav).toContain("Paragraaf");
    expect(nav).toContain('href="chapter-002.xhtml#chapter-002-title"');
  });
});
