import type { BrandTheme } from "./brands";

/**
 * Fixed EPUB layout for every book. Brand color is used sparingly
 * (rules, chapter mark, links) so the look stays calm and consistent.
 */
export function buildStylesheet(brand: BrandTheme): string {
  return `/* Katern house layout — brand: ${brand.name} */
@page {
  margin: 4%;
}
html {
  color: ${brand.ink};
  background: ${brand.paper};
}
body {
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.65;
  margin: 1.15em 1.2em 1.5em;
  color: ${brand.ink};
  background: ${brand.paper};
  font-size: 1em;
}
body.cover-page,
body.title-page,
body.about-page,
body.frontmatter,
body.backmatter,
body.toc-page,
body.chapter {
  max-width: 40em;
}
body.chapter {
  page-break-before: always;
  break-before: page;
}
h1, h2, h3 {
  font-family: Georgia, "Times New Roman", serif;
  font-weight: 700;
  line-height: 1.25;
  color: ${brand.ink};
}
h1 {
  font-size: 1.55em;
  margin: 0 0 0.85em;
  padding-bottom: 0.35em;
  border-bottom: 2px solid ${brand.accent};
}
h2 {
  font-size: 1.22em;
  margin: 1.35em 0 0.5em;
}
h3 {
  font-size: 1.08em;
  margin: 1.15em 0 0.4em;
}
p {
  margin: 0 0 0.9em;
}
ul, ol {
  margin: 0 0 0.9em;
  padding-left: 1.35em;
}
ul { list-style-type: disc; }
ol { list-style-type: decimal; }
li { margin: 0 0 0.3em; }
blockquote {
  margin: 0 0 0.9em;
  padding: 0.2em 0 0.2em 0.85em;
  border-left: 3px solid ${brand.accent};
  color: #44505a;
  font-style: italic;
  background: transparent;
}
pre {
  margin: 0 0 0.9em;
  padding: 0.75em 0.9em;
  background: ${brand.accentSoft};
  border: 1px solid ${brand.rule};
  overflow-x: auto;
  font-size: 0.92em;
  line-height: 1.45;
  white-space: pre-wrap;
}
code {
  font-family: "Courier New", Courier, monospace;
  font-size: 0.92em;
}
a {
  color: ${brand.accent};
  text-decoration: underline;
}
hr {
  border: none;
  border-top: 1px solid ${brand.rule};
  margin: 1.4em 0;
}
img {
  max-width: 100%;
  height: auto;
}
.brand-bar {
  display: block;
  margin: 0 0 1.2em;
}
.brand-bar img {
  width: 220px;
  height: auto;
}
.eyebrow {
  font-size: 0.78em;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${brand.accent};
  margin: 0 0 0.55em;
}
.category-pill {
  display: inline-block;
  margin: 0 0 1em;
  padding: 0.25em 0.7em;
  border: 1px solid ${brand.rule};
  border-radius: 2px;
  background: ${brand.accentSoft};
  color: ${brand.ink};
  font-size: 0.86em;
  letter-spacing: 0.02em;
}
.cover-wrap {
  text-align: center;
  margin: 0;
}
.cover-wrap img.cover {
  width: 100%;
  max-height: 85vh;
  object-fit: cover;
  border: 1px solid ${brand.rule};
}
.cover-fallback {
  min-height: 24em;
  padding: 2em 1.4em;
  background: ${brand.accentSoft};
  border: 1px solid ${brand.rule};
  text-align: left;
}
.cover-fallback .cover-title {
  font-size: 1.8em;
  margin: 0.8em 0 0.35em;
  border: none;
  padding: 0;
}
.cover-fallback .cover-author {
  color: #55606a;
  font-style: italic;
  margin: 0 0 1.2em;
}
.title-block h1 {
  border-bottom-color: ${brand.accent};
}
.title-block .subtitle {
  font-size: 1.05em;
  font-style: italic;
  color: #55606a;
  margin: 0.2em 0 0.8em;
}
.title-block .role-line {
  font-size: 0.92em;
  color: #55606a;
  margin: 0.15em 0 0.9em;
}
.about-grid h2 {
  font-size: 1.05em;
  margin-top: 1.3em;
  color: ${brand.accent};
  border: none;
}
.chapter-mark {
  color: ${brand.accent};
  font-size: 0.8em;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  margin: 0 0 0.4em;
}
.frontmatter h1,
.backmatter h1,
.toc-page h1,
.about-page h1,
.title-page h1 {
  page-break-before: avoid;
}
nav#toc ol {
  list-style-type: none;
  margin: 0;
  padding: 0;
}
nav#toc > ol > li {
  margin: 0 0 0.65em;
  padding-bottom: 0.35em;
  border-bottom: 1px solid ${brand.rule};
}
nav#toc > ol > li > a {
  font-weight: bold;
  text-decoration: none;
  color: ${brand.ink};
}
nav#toc ol ol {
  margin: 0.35em 0 0.15em 1em;
  list-style-type: none;
}
nav#toc ol ol a {
  font-weight: normal;
  text-decoration: none;
  color: #44505a;
}
.muted {
  color: #66707a;
  font-size: 0.95em;
}
`;
}
