import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { BRANDS, getBrand } from "../brands";
import {
  buildNav,
  createEpubBlob,
  defaultSectionText,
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
    expect(chapters[1].title).toBe("Twee");
  });
});

describe("parseChapters (markdown)", () => {
  it("keeps markdown layout inside chapters and collects section ids", () => {
    const chapters = parseChapters(
      `# Start

Dit is **vet**.

## Subkop

tekst

# Slot

Klaar.`,
      "Boek",
      "markdown",
    );

    expect(chapters).toHaveLength(2);
    expect(chapters[0].bodyXhtml).toContain("<strong>vet</strong>");
    expect(chapters[0].bodyXhtml).toMatch(/<h2[^>]*id="/);
    expect(chapters[0].sections.some((s) => s.title === "Subkop")).toBe(true);
  });
});

describe("markdownToXhtml", () => {
  it("escapes raw html", () => {
    const html = markdownToXhtml("Hallo <script>x</script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>");
  });
});

describe("xml helpers", () => {
  it("escapes and slugifies", () => {
    expect(escapeXml(`A & B`)).toBe("A &amp; B");
    expect(slugify("Mijn Boek!")).toBe("mijn-boek");
    expect(suggestedFilename("Café")).toBe("cafe.epub");
  });
});

describe("brands", () => {
  it("returns fixed themes for all handelsnamen", () => {
    expect(getBrand("walda-coaching").name).toBe("Walda Coaching");
    expect(getBrand("walda-zakelijk").accent).toMatch(/^#/);
    expect(getBrand("mediation-bureau-noord").name).toContain("Mediation");
    expect(getBrand("vertrouwenspersoon-noord").name).toContain(
      "Vertrouwenspersoon",
    );
  });
});

describe("createEpubBlob", () => {
  it("builds branded epub with cover, about, toc and chapter page breaks", async () => {
    const blob = await createEpubBlob({
      title: "Testboek",
      author: "Ada",
      format: "markdown",
      text: `# Opening

Intro.

## Details

Meer.

# Slot

Einde.`,
      extras: {
        brandId: "mediation-bureau-noord",
        category: "Mediation & conflict",
        blurb: "Voor wie bemiddelt in lastige gesprekken.",
        whatYouGet: "- Meer rust\n- Heldere stappen",
        enabledSections: ["foreword", "aboutAuthor", "colophon"],
        sectionTexts: {
          foreword: "Een kort voorwoord.",
        },
      },
    });

    const zip = await JSZip.loadAsync(blob);
    expect(await zip.file("mimetype")!.async("string")).toBe(
      "application/epub+zip",
    );
    expect(zip.file("EPUB/cover.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/title.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/about.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/foreword.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/images/logo.svg")).toBeTruthy();
    expect(zip.file("EPUB/chapter-001.xhtml")).toBeTruthy();

    const css = await zip.file("EPUB/styles.css")!.async("string");
    expect(css).toContain("page-break-before: always");
    expect(css).toContain(getBrand("mediation-bureau-noord").accent);

    const about = await zip.file("EPUB/about.xhtml")!.async("string");
    expect(about).toContain("Is dit boek iets voor jou?");
    expect(about).toContain("Mediation &amp; conflict");
    expect(about).toContain("Meer rust");

    const chapter = await zip.file("EPUB/chapter-001.xhtml")!.async("string");
    expect(chapter).toContain('class="chapter"');
    expect(chapter).toContain("Hoofdstuk 1 van 2");

    const opf = await zip.file("EPUB/package.opf")!.async("string");
    expect(opf.indexOf('idref="cover-page"')).toBeLessThan(
      opf.indexOf('idref="chapter-001"'),
    );
    expect(opf).toContain("Mediation Bureau Noord");
  });

  it("embeds uploaded cover image", async () => {
    const bytes = new TextEncoder().encode("fakepng");
    const blob = await createEpubBlob({
      title: "Met cover",
      text: "Alleen tekst.",
      extras: {
        coverImage: {
          bytes,
          mimeType: "image/png",
          extension: "png",
        },
      },
    });
    const zip = await JSZip.loadAsync(blob);
    expect(zip.file("EPUB/images/cover.png")).toBeTruthy();
    const cover = await zip.file("EPUB/cover.xhtml")!.async("string");
    expect(cover).toContain("images/cover.png");
    const opf = await zip.file("EPUB/package.opf")!.async("string");
    expect(opf).toContain('properties="cover-image"');
  });

  it("normalizes empty metadata", () => {
    const normalized = normalizeEpubInput({ title: "  ", text: "x" });
    expect(normalized.title).toBe("Zonder titel");
    expect(normalized.extras.brandId).toBe("walda-coaching");
  });

  it("fills default front matter from the handelsnaam", async () => {
    const blob = await createEpubBlob({
      title: "Rust vinden",
      author: "Walda",
      text: "Hoofdstuktekst.",
      extras: {
        brandId: "walda-zakelijk",
        enabledSections: ["dedication", "colophon"],
        sectionTexts: {},
      },
    });
    const zip = await JSZip.loadAsync(blob);
    const dedication = await zip.file("EPUB/dedication.xhtml")!.async("string");
    expect(dedication).toContain("Uitgegeven door Walda Zakelijk");
    expect(dedication).toContain("Voor wie vooruit wil");
    expect(dedication).toContain("lerende mens");
    const colophon = await zip.file("EPUB/colophon.xhtml")!.async("string");
    expect(colophon).toContain("Walda Zakelijk");
    expect(colophon).toContain("Rust vinden");
    expect(colophon).toContain("Tekst: Walda");
    const titlePage = await zip.file("EPUB/title.xhtml")!.async("string");
    expect(titlePage).toContain("Uitgegeven door Walda Zakelijk");
    expect(titlePage).toContain("Voor wie vooruit wil");
  });

  it("defaults author to Geert-Jan Walda", () => {
    const normalized = normalizeEpubInput({ title: "X", text: "y" });
    expect(normalized.author).toBe("Geert-Jan Walda");
  });

  it("keeps ISBN empty by default and embeds it when provided", async () => {
    const without = await createEpubBlob({
      title: "Zonder ISBN",
      text: "Tekst.",
      extras: { enabledSections: ["colophon"], sectionTexts: {} },
    });
    const zipWithout = await JSZip.loadAsync(without);
    const opfWithout = await zipWithout.file("EPUB/package.opf")!.async("string");
    expect(opfWithout).not.toContain("urn:isbn:");

    const withIsbn = await createEpubBlob({
      title: "Met ISBN",
      text: "Tekst.",
      extras: {
        isbn: "978-90-1234-567-8",
        enabledSections: ["colophon"],
        sectionTexts: {},
      },
    });
    const zip = await JSZip.loadAsync(withIsbn);
    const opf = await zip.file("EPUB/package.opf")!.async("string");
    expect(opf).toContain("urn:isbn:9789012345678");
    const colophon = await zip.file("EPUB/colophon.xhtml")!.async("string");
    expect(colophon).toContain("ISBN 978-90-1234-567-8");
  });

  it("skips empty further-reading and embeds an uploaded logo", async () => {
    const logoBytes = new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>");
    const blob = await createEpubBlob({
      title: "Logo test",
      text: "Tekst.",
      extras: {
        enabledSections: ["furtherReading", "foreword"],
        sectionTexts: {
          furtherReading: "",
          foreword: "Een voorwoord.",
        },
        logoImage: {
          bytes: logoBytes,
          mimeType: "image/svg+xml",
          extension: "svg",
        },
      },
    });
    const zip = await JSZip.loadAsync(blob);
    expect(zip.file("EPUB/furtherReading.xhtml")).toBeNull();
    expect(zip.file("EPUB/foreword.xhtml")).toBeTruthy();
    expect(zip.file("EPUB/images/logo.svg")).toBeTruthy();
    const opf = await zip.file("EPUB/package.opf")!.async("string");
    expect(opf).toContain("images/logo.svg");
  });
});

describe("brand themes", () => {
  it("uses site-derived and distinct accents and slogans", () => {
    expect(BRANDS["walda-coaching"].accent).toBe("#4692E5");
    expect(BRANDS["walda-coaching"].slogan).toBe("Voor wie verder wil");
    expect(BRANDS["mediation-bureau-noord"].accent).toBe("#14878B");
    expect(BRANDS["walda-zakelijk"].accent).toBe("#6E5A8C");
    expect(BRANDS["walda-zakelijk"].website).toBe("https://waldazakelijk.nl");
    expect(BRANDS["vertrouwenspersoon-noord"].accent).toBe("#9B6B54");
    expect(BRANDS["vertrouwenspersoon-noord"].website).toBe(
      "https://vertrouwenspersoonnoord.nl",
    );
  });
});

describe("section defaults", () => {
  it("names the handelsnaam in the opdracht and uses fixed dedicatie", () => {
    const text = defaultSectionText("dedication", {
      brandId: "mediation-bureau-noord",
      title: "Samen verder",
      author: "Anna",
    });
    expect(text).toContain("Uitgegeven door Mediation Bureau Noord");
    expect(text).toContain("Voor wie er samen uit wil komen");
    expect(text).toContain("vakgenoten");
  });

  it("keeps further reading empty by default", () => {
    expect(
      defaultSectionText("furtherReading", {
        brandId: "walda-coaching",
      }),
    ).toBe("");
  });

  it("mentions Babette Walda in the dankwoord", () => {
    const text = defaultSectionText("acknowledgements", {
      brandId: "vertrouwenspersoon-noord",
      author: "Geert-Jan Walda",
    });
    expect(text).toContain("Babette Walda");
  });

  it("uses the approved burn-out note for Walda Zakelijk", () => {
    const text = defaultSectionText("afterword", {
      brandId: "walda-zakelijk",
      includeCrisisHelpline: true,
    });
    expect(text).toContain("huisarts of bedrijfsarts");
  });
});

describe("buildNav", () => {
  it("lists front matter and chapters", () => {
    const chapters = parseChapters(
      `# Eén

## Paragraaf

Tekst.

# Twee

Slot.`,
      "Boek",
      "markdown",
    );
    const nav = buildNav({
      chapters,
      includeAbout: true,
      frontSections: [{ id: "foreword", title: "Voorwoord", href: "foreword.xhtml" }],
      backSections: [{ id: "colophon", title: "Colofon", href: "colophon.xhtml" }],
    });
    expect(nav).toContain("about.xhtml");
    expect(nav).toContain("foreword.xhtml");
    expect(nav).toContain("chapter-001.xhtml");
    expect(nav).toContain("colophon.xhtml");
  });
});
