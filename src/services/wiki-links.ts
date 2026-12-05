/** Extracts [[Note title]] references from Markdown. Pure. */
export function extractWikiLinks(md: string): string[] {
  // The editor may escape brackets when it writes Markdown: \[\[Title\]\]
  const text = md.replace(/\\([\[\]])/g, "$1");
  const titles: string[] = [];
  for (const m of text.matchAll(/\[\[([^\[\]\n]{1,200})\]\]/g)) {
    const title = m[1].trim();
    if (title && !titles.some((t) => t.toLowerCase() === title.toLowerCase())) titles.push(title);
  }
  return titles;
}
