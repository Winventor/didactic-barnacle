"use client";

import { useId, useMemo, useRef, useState, useTransition } from "react";
import {
  createEpubBlob,
  normalizeEpubInput,
  suggestedFilename,
  type EpubFormat,
} from "@/lib/epub/create-epub";
import { downloadFile } from "@/lib/export/export-utils";

const SAMPLE_PLAIN = `# Een ochtend aan het water

De mist hing laag over het kanaal. Alleen de roeiriemen klonken, regelmatig en zacht.

Aan de overkant stond een wilg die al jaren dezelfde kant op leunde, alsof hij meeluisterde.

# Later die dag

Tegen de middag brak de zon door. Het water werd spiegelglad, en de stad kwam weer dichterbij.`;

const SAMPLE_MARKDOWN = `# Een ochtend aan het water

De mist hing **laag** over het kanaal. Alleen de *roeiriemen* klonken, regelmatig en zacht.

## Wat er te zien was

- Een wilg aan de overkant
- Een smalle jaagpadstrook
- Een enkele fiets zonder bel

> Alsof de stad even was vergeten.

Later kwam er een briefje:

\`\`\`
Vertrek bij zonsopgang.
Neem water mee.
\`\`\`

Meer over waterwegen: [Rijkswaterstaat](https://www.rijkswaterstaat.nl).

# Later die dag

Tegen de middag brak de zon door. Het water werd spiegelglad, en de stad kwam weer dichterbij.

1. Koffie zetten
2. Notities ordenen
3. Verder varen
`;

export function EpubPageClient() {
  const titleId = useId();
  const authorId = useId();
  const languageId = useId();
  const textId = useId();
  const fileId = useId();
  const formatId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const previewBodyRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useState("Mijn boek");
  const [author, setAuthor] = useState("");
  const [language, setLanguage] = useState("nl");
  const [format, setFormat] = useState<EpubFormat>("plain");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const preview = normalizeEpubInput({ title, author, language, text, format });
  const canGenerate = text.trim().length > 0 && !pending;

  const markdownPreview = useMemo(() => {
    if (format !== "markdown" || !text.trim()) return "";
    return normalizeEpubInput({
      title,
      author,
      language,
      text,
      format,
    }).chapters
      .map(
        (chapter) =>
          `<h1 id="${escapePreview(chapter.id)}-title">${escapePreview(chapter.title)}</h1>\n${chapter.bodyXhtml}`,
      )
      .join("\n");
  }, [format, text, title, author, language]);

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

    const before = text.slice(0, index);
    const lineNumber = before.split("\n").length - 1;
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
      return;
    }

    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jumpToRelevantText = (
    chapterTitle: string,
    options?: { sectionTitle?: string; previewAnchorId?: string },
  ) => {
    if (options?.sectionTitle) {
      jumpToSourceHeading(options.sectionTitle, 2);
    } else {
      jumpToSourceHeading(chapterTitle, 1);
    }
    if (options?.previewAnchorId) {
      jumpToPreviewAnchor(options.previewAnchorId);
    } else if (format === "markdown") {
      const chapter = preview.chapters.find((item) => item.title === chapterTitle);
      if (chapter) jumpToPreviewAnchor(`${chapter.id}-title`);
    }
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
      setError(
        "Dit bestand kon niet worden gelezen. Probeer een .txt- of .md-bestand.",
      );
    }
  };

  const onGenerate = () => {
    setError(null);
    setDoneName(null);
    startTransition(async () => {
      try {
        if (!text.trim()) {
          setError("Plak of typ eerst wat tekst.");
          return;
        }
        const blob = await createEpubBlob({
          title,
          author,
          language,
          text,
          format,
        });
        const filename = suggestedFilename(title);
        downloadFile(blob, filename, "application/epub+zip");
        setDoneName(filename);
      } catch {
        setError(
          "Er ging iets mis bij het maken van de EPUB. Probeer het opnieuw.",
        );
      }
    });
  };

  const loadSample = () => {
    if (format === "markdown") {
      setText(SAMPLE_MARKDOWN);
    } else {
      setText(SAMPLE_PLAIN);
    }
    setTitle("Een ochtend aan het water");
    setAuthor("Voorbeeld");
    setError(null);
    setDoneName(null);
  };

  return (
    <div className="katern-root">
      <div className="katern-atmosphere" aria-hidden="true" />

      <header className="katern-header">
        <p className="katern-brand">Katern</p>
        <h1 className="katern-headline">Tekst wordt een EPUB</h1>
        <p className="katern-lead">
          Plak platte tekst of Markdown, geef een titel, en download een
          leesbaar e-boek voor je e-reader.
        </p>
      </header>

      <main className="katern-main">
        <form
          className="katern-form"
          onSubmit={(event) => {
            event.preventDefault();
            onGenerate();
          }}
        >
          <div className="katern-meta">
            <label className="katern-field" htmlFor={titleId}>
              <span>Titel</span>
              <input
                id={titleId}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titel van je boek"
                autoComplete="off"
                required
              />
            </label>

            <label className="katern-field" htmlFor={authorId}>
              <span>Auteur</span>
              <input
                id={authorId}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Optioneel"
                autoComplete="name"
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
                  value="plain"
                  checked={format === "plain"}
                  onChange={() => {
                    setFormat("plain");
                    setDoneName(null);
                  }}
                />
                <span>Platte tekst</span>
              </label>
              <label className="katern-format-option">
                <input
                  type="radio"
                  name="katern-format"
                  value="markdown"
                  checked={format === "markdown"}
                  onChange={() => {
                    setFormat("markdown");
                    setDoneName(null);
                  }}
                />
                <span>Markdown</span>
              </label>
            </div>
            <p className="katern-format-note">
              {format === "markdown"
                ? "Koppen, lijsten, vet/cursief, citaten, code en links gaan mee in de EPUB-lay-out."
                : "Tekst zonder opmaak. Gebruik # voor hoofdstukken."}
            </p>
          </fieldset>

          {text.trim() && preview.chapters.length > 0 ? (
            <nav className="katern-toc" aria-label="Inhoudsopgave">
              <div className="katern-toc-head">
                <p className="katern-toc-label">Inhoudsopgave</p>
                <p className="katern-toc-note">
                  Klik op een item om naar de betreffende tekst te springen. In
                  de EPUB staat deze inhoudsopgave vooraan met dezelfde links.
                </p>
              </div>
              <ol className="katern-toc-list">
                {preview.chapters.map((chapter) => {
                  const subSections = chapter.sections.filter(
                    (section) => section.level === 2,
                  );
                  return (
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
                      {subSections.length > 0 ? (
                        <ol>
                          {subSections.map((section) => (
                            <li key={section.id}>
                              <a
                                href={`#${section.id}`}
                                onClick={(event) => {
                                  event.preventDefault();
                                  jumpToRelevantText(chapter.title, {
                                    sectionTitle: section.title,
                                    previewAnchorId: section.id,
                                  });
                                }}
                              >
                                {section.title}
                              </a>
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </li>
                  );
                })}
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
                  onClick={loadSample}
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
                    ? "Plak hier Markdown…\n\n# Hoofdstuk\n## Paragraaf\n**vet**, *cursief*, lijsten, links…"
                    : "Plak hier je tekst…\n\nTip: begin een nieuw hoofdstuk met # Titel"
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

            <p className="katern-hint">
              {format === "markdown" ? (
                <>
                  Een <code>#</code>-regel start een nieuw hoofdstuk.{" "}
                  <code>##</code> en verdere Markdown-opmaak blijven in het
                  hoofdstuk zichtbaar.
                </>
              ) : (
                <>
                  Gebruik <code># Hoofdstuk</code> voor een nieuwe sectie. Lege
                  regels worden alinea&apos;s.
                </>
              )}
            </p>
          </div>

          <div className="katern-footer">
            <p className="katern-preview" aria-live="polite">
              {text.trim()
                ? `${preview.chapters.length} hoofdstuk${preview.chapters.length === 1 ? "" : "ken"} · ${format === "markdown" ? "Markdown" : "platte tekst"} · klaar om te downloaden`
                : "Nog geen tekst"}
            </p>
            <button
              type="submit"
              className="katern-cta"
              disabled={!canGenerate}
            >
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
