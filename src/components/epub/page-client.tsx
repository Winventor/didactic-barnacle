"use client";

import { useId, useRef, useState, useTransition } from "react";
import {
  createEpubBlob,
  normalizeEpubInput,
  suggestedFilename,
} from "@/lib/epub/create-epub";
import { downloadFile } from "@/lib/export/export-utils";

const SAMPLE = `# Een ochtend aan het water

De mist hing laag over het kanaal. Alleen de roeiriemen klonken, regelmatig en zacht.

Aan de overkant stond een wilg die al jaren dezelfde kant op leunde, alsof hij meeluisterde.

# Later die dag

Tegen de middag brak de zon door. Het water werd spiegelglad, en de stad kwam weer dichterbij.`;

export function EpubPageClient() {
  const titleId = useId();
  const authorId = useId();
  const languageId = useId();
  const textId = useId();
  const fileId = useId();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("Mijn boek");
  const [author, setAuthor] = useState("");
  const [language, setLanguage] = useState("nl");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [doneName, setDoneName] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const preview = normalizeEpubInput({ title, author, language, text });
  const canGenerate = text.trim().length > 0 && !pending;

  const onFile = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setDoneName(null);
    try {
      const content = await file.text();
      setText(content);
      if (!title.trim() || title === "Mijn boek") {
        const base = file.name.replace(/\.[^.]+$/, "").trim();
        if (base) setTitle(base);
      }
    } catch {
      setError("Dit bestand kon niet worden gelezen. Probeer een .txt-bestand.");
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
        const blob = await createEpubBlob({ title, author, language, text });
        const filename = suggestedFilename(title);
        downloadFile(blob, filename, "application/epub+zip");
        setDoneName(filename);
      } catch {
        setError("Er ging iets mis bij het maken van de EPUB. Probeer het opnieuw.");
      }
    });
  };

  return (
    <div className="katern-root">
      <div className="katern-atmosphere" aria-hidden="true" />

      <header className="katern-header">
        <p className="katern-brand">Katern</p>
        <h1 className="katern-headline">Tekst wordt een EPUB</h1>
        <p className="katern-lead">
          Plak je tekst, geef een titel, en download een leesbaar e-boek voor
          je e-reader.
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

          <div className="katern-text-block">
            <div className="katern-text-head">
              <label htmlFor={textId}>Tekst</label>
              <div className="katern-text-actions">
                <button
                  type="button"
                  className="katern-ghost"
                  onClick={() => {
                    setText(SAMPLE);
                    setTitle("Een ochtend aan het water");
                    setAuthor("Voorbeeld");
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
                  .txt openen
                </button>
                <input
                  ref={fileRef}
                  id={fileId}
                  type="file"
                  accept=".txt,text/plain"
                  className="katern-sr-only"
                  onChange={(e) => onFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            <textarea
              id={textId}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setDoneName(null);
              }}
              placeholder={
                "Plak hier je tekst…\n\nTip: begin een nieuw hoofdstuk met # Titel"
              }
              rows={16}
              spellCheck
            />
            <p className="katern-hint">
              Gebruik <code># Hoofdstuk</code> voor een nieuwe sectie. Lege
              regels worden alinea&apos;s.
            </p>
          </div>

          <div className="katern-footer">
            <p className="katern-preview" aria-live="polite">
              {text.trim()
                ? `${preview.chapters.length} hoofdstuk${preview.chapters.length === 1 ? "" : "ken"} · klaar om te downloaden`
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
