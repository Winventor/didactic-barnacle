"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  BOOK_CATEGORIES,
  BRAND_LIST,
  CRISIS_CATEGORIES,
  createEpubBlob,
  DEFAULT_AUTHOR,
  DEFAULT_EXTRAS,
  defaultSectionTexts,
  mergeBrandSettings,
  normalizeEpubInput,
  OPTIONAL_SECTIONS,
  sectionTemplateText,
  suggestPublicationId,
  suggestedFilename,
  type BrandId,
  type CoverImageInput,
  type EpubFormat,
  type LogoImageInput,
  type OptionalSectionId,
} from "@/lib/epub/create-epub";
import { getBrand } from "@/lib/epub/brands";
import type { BrandSettingsOverride } from "@/lib/epub/options";
import { downloadFile } from "@/lib/export/export-utils";

const SAMPLE_PLAIN = `# Eerste hoofdstuk

Een korte opening die de lezer meeneemt.

# Tweede hoofdstuk

Hier gaat het verhaal verder, op een nieuwe pagina.`;

const SAMPLE_MARKDOWN = `# Eerste hoofdstuk

Welkom. Dit boek helpt je **stappen** zetten.

## Wat je leert

- Overzicht
- Taal voor wat speelt
- Concrete vervolgstappen

# Tweede hoofdstuk

Op deze nieuwe pagina volgt het tweede deel.

1. Reflecteer
2. Kies één actie
3. Bespreek het indien nodig
`;

export function EpubPageClient() {
  const titleId = useId();
  const authorId = useId();
  const languageId = useId();
  const textId = useId();
  const fileId = useId();
  const coverId = useId();
  const logoId = useId();
  const formatId = useId();
  const brandId = useId();
  const categoryId = useId();
  const blurbId = useId();
  const takeawaysId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const previewBodyRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useState("Mijn boek");
  const [subtitle, setSubtitle] = useState("");
  const [author, setAuthor] = useState(DEFAULT_AUTHOR);
  const [language, setLanguage] = useState("nl");
  const [format, setFormat] = useState<EpubFormat>("plain");
  const [text, setText] = useState("");
  const [handelsnaam, setHandelsnaam] = useState<BrandId>("walda-coaching");
  const [category, setCategory] = useState<string>(BOOK_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [blurb, setBlurb] = useState("");
  const [whatYouGet, setWhatYouGet] = useState("");
  const [includeCrisisHelpline, setIncludeCrisisHelpline] = useState(false);
  const [isbn, setIsbn] = useState("");
  const [publicationId, setPublicationId] = useState("");
  const [version, setVersion] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [brandSettings, setBrandSettings] = useState<BrandSettingsOverride>({});
  const [enabledSections, setEnabledSections] = useState<OptionalSectionId[]>(
    DEFAULT_EXTRAS.enabledSections,
  );
  const [sectionTexts, setSectionTexts] = useState<
    Partial<Record<OptionalSectionId, string>>
  >(() =>
    defaultSectionTexts({
      brandId: "walda-coaching",
      title: "Mijn boek",
      author: DEFAULT_AUTHOR,
    }),
  );
  const touchedSectionsRef = useRef(new Set<OptionalSectionId>(["furtherReading"]));
  const [coverImage, setCoverImage] = useState<CoverImageInput | null>(null);
  const [coverName, setCoverName] = useState<string | null>(null);
  const [logoImage, setLogoImage] = useState<LogoImageInput | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const brand = mergeBrandSettings(handelsnaam, brandSettings);
  const resolvedCategory =
    category === "Overig" ? customCategory.trim() || "Overig" : category;

  useEffect(() => {
    const resolvedBrand = mergeBrandSettings(handelsnaam, brandSettings);
    const defaults = defaultSectionTexts({
      brandId: handelsnaam,
      brand: resolvedBrand,
      title,
      author,
      year,
      publicationId,
      version,
      isbn,
      includeCrisisHelpline,
    });
    setSectionTexts((previous) => {
      const next = { ...defaults };
      for (const id of Object.keys(defaults) as OptionalSectionId[]) {
        if (touchedSectionsRef.current.has(id) && previous[id] != null) {
          next[id] = previous[id]!;
        }
      }
      return next;
    });
  }, [
    handelsnaam,
    title,
    author,
    year,
    publicationId,
    version,
    isbn,
    includeCrisisHelpline,
    brandSettings,
  ]);

  const extras = useMemo(
    () => ({
      brandId: handelsnaam,
      category: resolvedCategory,
      subtitle,
      blurb,
      whatYouGet,
      coverImage,
      logoImage,
      enabledSections,
      sectionTexts,
      includeCrisisHelpline,
      isbn,
      publicationId,
      version,
      year,
      brandSettings,
      namesColleagues: "",
      namesThinkers: "",
      namesBook: "",
      extraThanks: "",
    }),
    [
      handelsnaam,
      resolvedCategory,
      subtitle,
      blurb,
      whatYouGet,
      coverImage,
      logoImage,
      enabledSections,
      sectionTexts,
      includeCrisisHelpline,
      isbn,
      publicationId,
      version,
      year,
      brandSettings,
    ],
  );

  const preview = normalizeEpubInput({
    title,
    author,
    language,
    text,
    format,
    extras,
  });
  const canGenerate = text.trim().length > 0 && !pending;

  const markdownPreview = useMemo(() => {
    if (format !== "markdown" || !text.trim()) return "";
    return preview.chapters
      .map(
        (chapter) =>
          `<h1 id="${escapePreview(chapter.id)}-title">${escapePreview(chapter.title)}</h1>\n${chapter.bodyXhtml}`,
      )
      .join("\n");
  }, [format, text, preview.chapters]);

  const jumpToSourceHeading = (headingTitle: string, level?: 1 | 2 | 3) => {
    const area = textAreaRef.current;
    if (!area) return;
    const levels = level ? [level] : ([1, 2, 3] as const);
    let index = -1;
    let marker = "";
    for (const current of levels) {
      marker = `${"#".repeat(current)} ${headingTitle}`;
      index = text.indexOf(marker);
      if (index >= 0) break;
    }
    if (index < 0) return;
    area.focus();
    area.setSelectionRange(index, index + marker.length);
    const lineNumber = text.slice(0, index).split("\n").length - 1;
    const styles = window.getComputedStyle(area);
    const lineHeight = Number.parseFloat(styles.lineHeight) || 22;
    const paddingTop = Number.parseFloat(styles.paddingTop) || 0;
    area.scrollTop = Math.max(0, lineNumber * lineHeight - paddingTop - 24);
  };

  const jumpToPreviewAnchor = (anchorId: string) => {
    if (format !== "markdown") return;
    const root = previewBodyRef.current;
    if (!root) return;
    const target = root.querySelector<HTMLElement>(`#${CSS.escape(anchorId)}`);
    if (!target) return;
    const panel = root.closest(".katern-md-preview");
    if (panel instanceof HTMLElement) {
      const panelRect = panel.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      panel.scrollTo({
        top: panel.scrollTop + (targetRect.top - panelRect.top) - 16,
        behavior: "smooth",
      });
    }
  };

  const jumpToRelevantText = (
    chapterTitle: string,
    options?: { sectionTitle?: string; previewAnchorId?: string },
  ) => {
    if (options?.sectionTitle) jumpToSourceHeading(options.sectionTitle, 2);
    else jumpToSourceHeading(chapterTitle, 1);
    if (options?.previewAnchorId) jumpToPreviewAnchor(options.previewAnchorId);
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setDoneName(null);
    try {
      const content = await file.text();
      setText(content);
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".md") || lower.endsWith(".markdown")) {
        setFormat("markdown");
      }
      if (!title.trim() || title === "Mijn boek") {
        const base = file.name.replace(/\.[^.]+$/, "").trim();
        if (base) setTitle(base);
      }
    } catch {
      setError("Dit bestand kon niet worden gelezen.");
    }
  };

  const onCover = async (file: File | null) => {
    if (!file) return;
    setError(null);
    try {
      if (!file.type.startsWith("image/")) {
        setError("Kies een afbeelding (JPG, PNG of WebP) als omslag.");
        return;
      }
      const buffer = new Uint8Array(await file.arrayBuffer());
      const extension = file.type.includes("png")
        ? "png"
        : file.type.includes("webp")
          ? "webp"
          : "jpg";
      const mimeType =
        extension === "png"
          ? "image/png"
          : extension === "webp"
            ? "image/webp"
            : "image/jpeg";
      setCoverImage({ bytes: buffer, mimeType, extension });
      setCoverName(file.name);
    } catch {
      setError("De omslagafbeelding kon niet worden gelezen.");
    }
  };

  const onLogo = async (file: File | null) => {
    if (!file) return;
    setError(null);
    try {
      const isSvg =
        file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
      if (!file.type.startsWith("image/") && !isSvg) {
        setError("Kies een logo (SVG, PNG, JPG of WebP).");
        return;
      }
      const buffer = new Uint8Array(await file.arrayBuffer());
      const extension = isSvg
        ? "svg"
        : file.type.includes("png")
          ? "png"
          : file.type.includes("webp")
            ? "webp"
            : "jpg";
      const mimeType =
        extension === "svg"
          ? "image/svg+xml"
          : extension === "png"
            ? "image/png"
            : extension === "webp"
              ? "image/webp"
              : "image/jpeg";
      setLogoImage({ bytes: buffer, mimeType, extension });
      setLogoName(file.name);
    } catch {
      setError("Het logo kon niet worden gelezen.");
    }
  };

  const toggleSection = (id: OptionalSectionId) => {
    setEnabledSections((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const onHandelsnaamChange = (next: BrandId) => {
    touchedSectionsRef.current = new Set(["furtherReading"]);
    setHandelsnaam(next);
    setBrandSettings({});
    setLogoImage(null);
    setLogoName(null);
    if (!author.trim() || author === DEFAULT_AUTHOR) {
      setAuthor(getBrand(next).defaultAuthor);
    }
  };

  const onCategoryChange = (next: string) => {
    setCategory(next);
    if ((CRISIS_CATEGORIES as readonly string[]).includes(next)) {
      setIncludeCrisisHelpline(true);
    }
  };

  const onSectionTextChange = (id: OptionalSectionId, value: string) => {
    touchedSectionsRef.current.add(id);
    setSectionTexts((current) => ({ ...current, [id]: value }));
  };

  const resetSectionText = (id: OptionalSectionId) => {
    touchedSectionsRef.current.delete(id);
    const template = sectionTemplateText(id, {
      brandId: handelsnaam,
      brand,
      title,
      author,
      year,
      publicationId,
      version,
      isbn,
      includeCrisisHelpline,
    });
    setSectionTexts((current) => ({
      ...current,
      [id]: template,
    }));
  };

  const onGenerate = () => {
    setError(null);
    setDoneName(null);
    startTransition(async () => {
      try {
        if (!text.trim()) {
          setError("Plak of typ eerst de boektekst.");
          return;
        }
        const blob = await createEpubBlob({
          title,
          author,
          language,
          text,
          format,
          extras,
        });
        const filename = suggestedFilename(title);
        downloadFile(blob, filename, "application/epub+zip");
        setDoneName(filename);
      } catch {
        setError("Er ging iets mis bij het maken van de EPUB.");
      }
    });
  };

  return (
    <div className="katern-root" style={{ ["--k-moss" as string]: brand.accent, ["--k-moss-deep" as string]: brand.ink }}>
      <div className="katern-atmosphere" aria-hidden="true" />

      <header className="katern-header">
        <p className="katern-brand">Katern</p>
        <h1 className="katern-headline">Vaste lay-out, per handelsnaam</h1>
        <p className="katern-lead">
          Kies merk, omslag, categorie en onderdelen. Elk boek krijgt dezelfde
          structuur; alleen de merkkleur en het logo wisselen subtiel.
        </p>
      </header>

      <main className="katern-main">
        <aside className="katern-layout-guide" aria-label="Lay-outvoorstel">
          <p className="katern-toc-label">Vaste volgorde in elke EPUB</p>
          <ol>
            <li>Omslag (afbeelding of merkcover)</li>
            <li>Titelpagina met logo + categorie</li>
            <li>Over dit boek (voor wie / wat je krijgt)</li>
            <li>Gekozen voorwerk (opdracht, voorwoord, …)</li>
            <li>Inhoudsopgave (klikbaar)</li>
            <li>Hoofdstukken — elk op een nieuwe pagina</li>
            <li>Gekozen nawerk (nawoord, auteur, bronnen, colofon, …)</li>
          </ol>
          <p className="katern-format-note">
            Tip: houd de merkkleur rustig in accenten (streep onder titel,
            links, categorie). De leestekst blijft donker op licht papier.
          </p>
        </aside>

        <form
          className="katern-form"
          onSubmit={(event) => {
            event.preventDefault();
            onGenerate();
          }}
        >
          <fieldset className="katern-format">
            <legend>Handelsnaam</legend>
            <div className="katern-brand-grid" role="radiogroup" aria-labelledby={brandId}>
              <span id={brandId} className="katern-sr-only">
                Handelsnaam
              </span>
              {BRAND_LIST.map((item) => (
                <label
                  key={item.id}
                  className={
                    handelsnaam === item.id
                      ? "katern-brand-card is-active"
                      : "katern-brand-card"
                  }
                  style={{
                    ["--brand-accent" as string]: item.accent,
                    ["--brand-soft" as string]: item.accentSoft,
                  }}
                >
                  <input
                    type="radio"
                    name="handelsnaam"
                    value={item.id}
                    checked={handelsnaam === item.id}
                    onChange={() => onHandelsnaamChange(item.id)}
                  />
                  <span className="katern-brand-swatch" aria-hidden="true" />
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.tagline}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="katern-meta">
            <label className="katern-field" htmlFor={titleId}>
              <span>Titel</span>
              <input
                id={titleId}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>
            <label className="katern-field" htmlFor={`${titleId}-sub`}>
              <span>Ondertitel</span>
              <input
                id={`${titleId}-sub`}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Optioneel"
              />
            </label>
            <label className="katern-field" htmlFor={authorId}>
              <span>Auteur</span>
              <input
                id={authorId}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={DEFAULT_AUTHOR}
              />
            </label>
            <label className="katern-field" htmlFor={languageId}>
              <span>Taal</span>
              <select
                id={languageId}
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="nl">Nederlands</option>
                <option value="en">English</option>
                <option value="de">Deutsch</option>
                <option value="fr">Français</option>
              </select>
            </label>
          </div>

          <div className="katern-meta">
            <label className="katern-field" htmlFor={categoryId}>
              <span>Categorie</span>
              <select
                id={categoryId}
                value={category}
                onChange={(e) => onCategoryChange(e.target.value)}
              >
                {BOOK_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            {category === "Overig" ? (
              <label className="katern-field" htmlFor={`${categoryId}-custom`}>
                <span>Eigen categorie</span>
                <input
                  id={`${categoryId}-custom`}
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Bijv. Teamdynamiek"
                />
              </label>
            ) : (
              <div className="katern-field">
                <span>Gekozen merk</span>
                <p className="katern-format-note" style={{ marginTop: "0.75rem" }}>
                  {brand.name} · {brand.slogan}
                </p>
                <p className="katern-format-note">{brand.roleLine}</p>
              </div>
            )}
          </div>

          <fieldset className="katern-format">
            <legend>Labelinstellingen (tot volgende wijziging)</legend>
            <p className="katern-format-note">
              Contact en adres komen uit deze velden, niet hard in de
              standaardteksten. Lege telefoon = nog invullen.
            </p>
            <div className="katern-meta">
              <label className="katern-field">
                <span>Website</span>
                <input
                  value={brandSettings.website ?? brand.website}
                  onChange={(e) =>
                    setBrandSettings((current) => ({
                      ...current,
                      website: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="katern-field">
                <span>E-mail</span>
                <input
                  value={brandSettings.email ?? brand.email}
                  onChange={(e) =>
                    setBrandSettings((current) => ({
                      ...current,
                      email: e.target.value,
                    }))
                  }
                />
              </label>
              <label className="katern-field">
                <span>Telefoon</span>
                <input
                  value={brandSettings.phone ?? brand.phone}
                  onChange={(e) =>
                    setBrandSettings((current) => ({
                      ...current,
                      phone: e.target.value,
                    }))
                  }
                  placeholder="Nog invullen"
                />
              </label>
              <label className="katern-field">
                <span>ISBN</span>
                <input
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="Leeg laten tenzij bekend"
                />
              </label>
              <label className="katern-field">
                <span>Publicatienummer</span>
                <input
                  value={publicationId}
                  onChange={(e) => setPublicationId(e.target.value)}
                  placeholder="Optioneel, bijv. WC-EB-2026-001"
                />
              </label>
              <label className="katern-field">
                <span>Jaar uitgave</span>
                <input
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </label>
              <label className="katern-field">
                <span>Versie</span>
                <input
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="Optioneel"
                />
              </label>
            </div>
            <div className="katern-text-actions" style={{ marginTop: "0.5rem" }}>
              <button
                type="button"
                className="katern-ghost"
                onClick={() =>
                  setPublicationId(suggestPublicationId(brand))
                }
              >
                Publicatienummer voorstellen
              </button>
            </div>
            <label className="katern-format-option" style={{ marginTop: "0.75rem" }}>
              <input
                type="checkbox"
                checked={includeCrisisHelpline}
                onChange={(e) => setIncludeCrisisHelpline(e.target.checked)}
              />
              <span>
                <strong>Nawoord: hulpzin toevoegen</strong>
                <small>
                  Bij somberheid, rouw of burn-out (113/112; bij Walda Zakelijk
                  huisarts/bedrijfsarts). Gaat automatisch aan bij die
                  categorieën.
                </small>
              </span>
            </label>
          </fieldset>

          <div className="katern-field">
            <span>Logo handelsnaam</span>
            <div className="katern-text-actions">
              <button
                type="button"
                className="katern-ghost"
                onClick={() => logoRef.current?.click()}
              >
                {logoName ? "Ander logo…" : "Logo kiezen"}
              </button>
              {logoName ? (
                <button
                  type="button"
                  className="katern-ghost"
                  onClick={() => {
                    setLogoImage(null);
                    setLogoName(null);
                  }}
                >
                  Logo wissen
                </button>
              ) : null}
              <input
                ref={logoRef}
                id={logoId}
                type="file"
                accept="image/*,.svg"
                className="katern-sr-only"
                onChange={(e) => onLogo(e.target.files?.[0] ?? null)}
              />
            </div>
            <p className="katern-format-note">
              {logoName
                ? `Gekozen: ${logoName}`
                : "Primair leeg: zonder upload gebruikt Katern een eenvoudige merkkleur-placeholder tot het echte logo er is (WZ/VPN)."}
            </p>
          </div>

          <div className="katern-field">
            <span>Omslagafbeelding (voorkant)</span>
            <div className="katern-text-actions">
              <button
                type="button"
                className="katern-ghost"
                onClick={() => coverRef.current?.click()}
              >
                {coverName ? "Andere omslag…" : "Omslag kiezen"}
              </button>
              {coverName ? (
                <button
                  type="button"
                  className="katern-ghost"
                  onClick={() => {
                    setCoverImage(null);
                    setCoverName(null);
                  }}
                >
                  Omslag wissen
                </button>
              ) : null}
              <input
                ref={coverRef}
                id={coverId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="katern-sr-only"
                onChange={(e) => onCover(e.target.files?.[0] ?? null)}
              />
            </div>
            <p className="katern-format-note">
              {coverName
                ? `Gekozen: ${coverName}`
                : "Geen afbeelding? Dan maakt Katern een rustige merkcover met logo en titel."}
            </p>
          </div>

          <label className="katern-field" htmlFor={blurbId}>
            <span>Waarom dit boek / voor wie</span>
            <textarea
              id={blurbId}
              rows={3}
              value={blurb}
              onChange={(e) => setBlurb(e.target.value)}
              placeholder="In één korte alinea: voor wie is dit boek, en welk probleem of verlangen raakt het?"
            />
          </label>

          <label className="katern-field" htmlFor={takeawaysId}>
            <span>Wat de lezer krijgt</span>
            <textarea
              id={takeawaysId}
              rows={4}
              value={whatYouGet}
              onChange={(e) => setWhatYouGet(e.target.value)}
              placeholder={"- Inzicht in …\n- Taal voor …\n- Concrete stappen om …"}
            />
          </label>

          <fieldset className="katern-format">
            <legend>Onderdelen die je wilt toevoegen</legend>
            <p className="katern-format-note">
              Alle onderdelen staan standaard aan met voorbeeldtekst per
              handelsnaam. Pas de tekst aan of herstel de standaard. De opdracht
              noemt altijd de gekozen handelsnaam als opdrachtgever.
            </p>
            <div className="katern-options-grid">
              {OPTIONAL_SECTIONS.map((section) => {
                const checked = enabledSections.includes(section.id);
                return (
                  <div key={section.id} className="katern-option-block">
                    <label className="katern-format-option">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSection(section.id)}
                      />
                      <span>
                        <strong>{section.label}</strong>
                        <small>{section.description}</small>
                      </span>
                    </label>
                    {checked ? (
                      <>
                        <textarea
                          rows={5}
                          value={sectionTexts[section.id] ?? ""}
                          placeholder={section.placeholder}
                          onChange={(e) =>
                            onSectionTextChange(section.id, e.target.value)
                          }
                        />
                        <button
                          type="button"
                          className="katern-linkish"
                          onClick={() => resetSectionText(section.id)}
                        >
                          Herstel standaardtekst
                        </button>
                      </>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="katern-format">
            <legend>Invoer</legend>
            <div
              className="katern-format-options"
              role="radiogroup"
              aria-labelledby={formatId}
            >
              <span id={formatId} className="katern-sr-only">
                Invoerformaat
              </span>
              <label className="katern-format-option">
                <input
                  type="radio"
                  name="katern-format"
                  checked={format === "plain"}
                  onChange={() => setFormat("plain")}
                />
                <span>Platte tekst</span>
              </label>
              <label className="katern-format-option">
                <input
                  type="radio"
                  name="katern-format"
                  checked={format === "markdown"}
                  onChange={() => setFormat("markdown")}
                />
                <span>Markdown</span>
              </label>
            </div>
          </fieldset>

          {text.trim() && preview.chapters.length > 0 ? (
            <nav className="katern-toc" aria-label="Inhoudsopgave">
              <div className="katern-toc-head">
                <p className="katern-toc-label">Hoofdstukken</p>
                <p className="katern-toc-note">
                  Elk hoofdstuk start in de EPUB op een nieuwe pagina. Klik om
                  naar de betreffende tekst te springen.
                </p>
              </div>
              <ol className="katern-toc-list">
                {preview.chapters.map((chapter) => (
                  <li key={chapter.id}>
                    <a
                      href={`#${chapter.id}-title`}
                      onClick={(event) => {
                        event.preventDefault();
                        jumpToRelevantText(chapter.title, {
                          previewAnchorId: `${chapter.id}-title`,
                        });
                      }}
                    >
                      {chapter.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}

          <div className="katern-text-block">
            <div className="katern-text-head">
              <label htmlFor={textId}>
                {format === "markdown" ? "Markdown" : "Tekst"}
              </label>
              <div className="katern-text-actions">
                <button
                  type="button"
                  className="katern-ghost"
                  onClick={() => {
                    setText(format === "markdown" ? SAMPLE_MARKDOWN : SAMPLE_PLAIN);
                    setTitle("Voorbeeldboek");
                    setAuthor(brand.name);
                    setBlurb(
                      `Dit voorbeeldboek hoort bij ${brand.name}: kort, helder en praktisch.`,
                    );
                    setWhatYouGet(
                      "- Snel overzicht\n- Een vaste structuur\n- Iets om morgen toe te passen",
                    );
                    setError(null);
                    setDoneName(null);
                  }}
                >
                  Voorbeeld laden
                </button>
                <button
                  type="button"
                  className="katern-ghost"
                  onClick={() => fileRef.current?.click()}
                >
                  Bestand openen
                </button>
                <input
                  ref={fileRef}
                  id={fileId}
                  type="file"
                  accept=".txt,.md,.markdown,text/plain,text/markdown"
                  className="katern-sr-only"
                  onChange={(e) => onFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>

            <div
              className={
                format === "markdown"
                  ? "katern-editor katern-editor-split"
                  : "katern-editor"
              }
            >
              <textarea
                ref={textAreaRef}
                id={textId}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setDoneName(null);
                }}
                placeholder={
                  format === "markdown"
                    ? "# Hoofdstuk\n\nTekst…\n\n# Volgend hoofdstuk"
                    : "# Hoofdstuk\n\nTekst…"
                }
                rows={16}
                spellCheck={format === "plain"}
              />
              {format === "markdown" ? (
                <div className="katern-md-preview" aria-live="polite">
                  <p className="katern-md-preview-label">Voorbeeld lay-out</p>
                  {markdownPreview ? (
                    <div
                      ref={previewBodyRef}
                      className="katern-md-preview-body"
                      dangerouslySetInnerHTML={{ __html: markdownPreview }}
                    />
                  ) : (
                    <p className="katern-md-preview-empty">
                      Typ of plak Markdown om de lay-out te zien.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className="katern-footer">
            <p className="katern-preview" aria-live="polite">
              {text.trim()
                ? `${preview.chapters.length} hoofdstuk${preview.chapters.length === 1 ? "" : "ken"} · ${brand.name} · ${resolvedCategory}`
                : "Nog geen tekst"}
            </p>
            <button type="submit" className="katern-cta" disabled={!canGenerate}>
              {pending ? "Bezig…" : "Download EPUB"}
            </button>
          </div>

          {error ? (
            <p className="katern-status katern-status-error" role="alert">
              {error}
            </p>
          ) : null}
          {doneName ? (
            <p className="katern-status katern-status-ok" role="status">
              Gedownload als <strong>{doneName}</strong>
            </p>
          ) : null}
        </form>
      </main>
    </div>
  );
}

function escapePreview(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
