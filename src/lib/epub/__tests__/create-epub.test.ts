import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { createEpubBlob, normalizeEpubInput, suggestedFilename } from "../create-epub";
import { parseChapters } from "../parse-chapters";
import { escapeXml, slugify } from "../xml";

describe("parseChapters", () => {
  it("splits on markdown headings and blank lines", () => {
    const chapters = parseChapters(
      `# Eén

Eerste alinea.

Tweede alinea.

# Twee

Alleen dit.`,
      "Fallback",
    );

    expect(chapters).toHaveLength(2);
    expect(chapters[0]).toEqual({
      title: "Eén",
      paragraphs: ["Eerste alinea.", "Tweede alinea."],
    });
    expect(chapters[1]).toEqual({
      title: "Twee",
      paragraphs: ["Alleen dit."],
    });
  });

  it("uses a single chapter without headings", () => {
    const chapters = parseChapters("Hallo wereld.\n\nNog een zin.", "Mijn boek");
    expect(chapters).toEqual([
      {
        title: "Mijn boek",
        paragraphs: ["Hallo wereld.", "Nog een zin."],
      },
    ]);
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

  it("normalizes empty metadata", () => {
    const normalized = normalizeEpubInput({
      title: "  ",
      text: "Alleen tekst.",
    });
    expect(normalized.title).toBe("Zonder titel");
    expect(normalized.author).toBe("Onbekende auteur");
    expect(normalized.language).toBe("nl");
    expect(normalized.chapters).toHaveLength(1);
  });
});
