export type EpubChapter = {
  title: string;
  paragraphs: string[];
};

const HEADING_RE = /^(#{1,3})\s+(.+)$/;

function flushParagraph(
  buffer: string[],
  paragraphs: string[],
): void {
  const text = buffer.join(" ").replace(/\s+/g, " ").trim();
  if (text) paragraphs.push(text);
  buffer.length = 0;
}

/**
 * Split plain text into chapters.
 * Lines starting with `#`, `##` or `###` start a new chapter.
 * Blank lines separate paragraphs. Without headings, everything becomes one chapter.
 */
export function parseChapters(
  text: string,
  fallbackTitle = "Inhoud",
): EpubChapter[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const chapters: EpubChapter[] = [];
  let currentTitle = fallbackTitle;
  let paragraphs: string[] = [];
  let buffer: string[] = [];
  let sawHeading = false;

  const pushChapter = () => {
    flushParagraph(buffer, paragraphs);
    if (paragraphs.length > 0 || sawHeading) {
      chapters.push({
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

  if (chapters.length === 0) {
    return [{ title: fallbackTitle, paragraphs: [] }];
  }

  return chapters;
}
