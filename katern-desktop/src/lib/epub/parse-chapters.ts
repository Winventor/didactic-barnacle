import { annotateBodyHeadings, type TocSection } from "./headings";
import { markdownToXhtml } from "./markdown-to-xhtml";
import { escapeXml } from "./xml";

export type EpubFormat = "plain" | "markdown";

export type EpubChapter = {
  id: string;
  title: string;
  bodyXhtml: string;
  sections: TocSection[];
};

const HEADING_RE = /^(#{1,3})\s+(.+)$/;
const H1_RE = /^#\s+(.+)$/;

function chapterId(index: number): string {
  return `chapter-${String(index + 1).padStart(3, "0")}`;
}

function flushParagraph(buffer: string[], paragraphs: string[]): void {
  const text = buffer.join(" ").replace(/\s+/g, " ").trim();
  if (text) paragraphs.push(text);
  buffer.length = 0;
}

function paragraphsToXhtml(paragraphs: string[]): string {
  if (paragraphs.length === 0) return "";
  return paragraphs.map((p) => `<p>${escapeXml(p)}</p>`).join("\n");
}

function finalizeChapter(
  index: number,
  title: string,
  bodyXhtml: string,
): EpubChapter {
  const id = chapterId(index);
  const annotated = annotateBodyHeadings(bodyXhtml, id);
  return {
    id,
    title,
    bodyXhtml: annotated.bodyXhtml,
    sections: annotated.sections,
  };
}

/**
 * Split plain text into chapters.
 * Lines starting with `#`, `##` or `###` start a new chapter.
 * Blank lines separate paragraphs. Without headings, everything becomes one chapter.
 */
export function parsePlainChapters(
  text: string,
  fallbackTitle = "Inhoud",
): EpubChapter[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const drafts: { title: string; paragraphs: string[] }[] = [];
  let currentTitle = fallbackTitle;
  let paragraphs: string[] = [];
  let buffer: string[] = [];
  let sawHeading = false;

  const pushChapter = () => {
    flushParagraph(buffer, paragraphs);
    if (paragraphs.length > 0 || sawHeading) {
      drafts.push({
        title: currentTitle.trim() || fallbackTitle,
        paragraphs: [...paragraphs],
      });
    }
    paragraphs = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const heading = line.trim().match(HEADING_RE);
    if (heading) {
      pushChapter();
      currentTitle = heading[2].trim();
      sawHeading = true;
      continue;
    }

    if (line.trim() === "") {
      flushParagraph(buffer, paragraphs);
      continue;
    }

    buffer.push(line.trim());
  }

  pushChapter();

  if (drafts.length === 0) {
    return [finalizeChapter(0, fallbackTitle, "")];
  }

  return drafts.map((draft, index) =>
    finalizeChapter(index, draft.title, paragraphsToXhtml(draft.paragraphs)),
  );
}

/**
 * Split Markdown on `#` (H1) chapter titles.
 * Remaining Markdown (##, lists, emphasis, …) is rendered to XHTML inside each chapter.
 */
export function parseMarkdownChapters(
  text: string,
  fallbackTitle = "Inhoud",
): EpubChapter[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const drafts: { title: string; body: string }[] = [];
  let currentTitle = fallbackTitle;
  let bodyLines: string[] = [];
  let sawHeading = false;

  const pushChapter = () => {
    const body = bodyLines.join("\n").trim();
    if (body || sawHeading) {
      drafts.push({
        title: currentTitle.trim() || fallbackTitle,
        body,
      });
    }
    bodyLines = [];
  };

  for (const rawLine of lines) {
    const heading = rawLine.trim().match(H1_RE);
    if (heading) {
      pushChapter();
      currentTitle = heading[1].trim();
      sawHeading = true;
      continue;
    }
    bodyLines.push(rawLine);
  }

  pushChapter();

  if (drafts.length === 0) {
    return [finalizeChapter(0, fallbackTitle, "")];
  }

  return drafts.map((draft, index) =>
    finalizeChapter(index, draft.title, markdownToXhtml(draft.body)),
  );
}

export function parseChapters(
  text: string,
  fallbackTitle = "Inhoud",
  format: EpubFormat = "plain",
): EpubChapter[] {
  return format === "markdown"
    ? parseMarkdownChapters(text, fallbackTitle)
    : parsePlainChapters(text, fallbackTitle);
}

export type { TocSection };
