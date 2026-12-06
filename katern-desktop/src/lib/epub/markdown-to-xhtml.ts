import MarkdownIt from "markdown-it";

const md = new MarkdownIt({
  html: false,
  xhtmlOut: true,
  breaks: false,
  linkify: true,
  typographer: true,
});

md.validateLink = (url) => {
  const value = url.trim().toLowerCase();
  return (
    value.startsWith("http:") ||
    value.startsWith("https:") ||
    value.startsWith("mailto:") ||
    value.startsWith("#")
  );
};

/** Convert Markdown to an XHTML fragment suitable for EPUB chapter bodies. */
export function markdownToXhtml(markdown: string): string {
  const source = markdown.trim();
  if (!source) return "";
  return md.render(source).trim();
}
