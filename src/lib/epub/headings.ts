import { escapeXml, slugify } from "./xml";

export type TocSection = {
  title: string;
  id: string;
  level: 2 | 3;
};

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "");
}

function decodeBasicEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Ensure h2/h3 elements have stable ids and collect them for a nested TOC.
 */
export function annotateBodyHeadings(
  bodyXhtml: string,
  chapterKey: string,
): { bodyXhtml: string; sections: TocSection[] } {
  const sections: TocSection[] = [];
  let counter = 0;

  const annotated = bodyXhtml.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_match, levelRaw: string, attrs: string, inner: string) => {
      const level = Number(levelRaw) as 2 | 3;
      const existing = attrs.match(/\sid\s*=\s*"([^"]+)"/i);
      counter += 1;
      const title = decodeBasicEntities(stripTags(inner)).trim() || `Sectie ${counter}`;
      const id =
        existing?.[1] ?? `${chapterKey}-s${String(counter).padStart(2, "0")}-${slugify(title)}`;

      if (!sections.some((section) => section.id === id)) {
        sections.push({ title, id, level });
      }

      const attrsWithoutId = attrs.replace(/\sid\s*=\s*"[^"]*"/i, "");
      return `<h${level}${attrsWithoutId} id="${escapeXml(id)}">${inner}</h${level}>`;
    },
  );

  return { bodyXhtml: annotated, sections };
}
