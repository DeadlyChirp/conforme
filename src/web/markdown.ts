import { el } from "./dom.ts";

/**
 * Shows the exported file itself, so the page and the download cannot differ. Reads only the few marks that toMarkdown writes.
 * Text goes through text nodes. A link is kept only when it points to GitHub or EUR-Lex.
 */
const SAFE = /^https:\/\/(github\.com|eur-lex\.europa\.eu)\//;
const MARK = /`([^`]*)`|\*\*(.+?)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https:[^)\s]+)\)|(https:\/\/eur-lex\.europa\.eu\/[^\s)]+)/g;

function inline(s: string): (Node | string)[] {
  const out: (Node | string)[] = [];
  let at = 0;
  for (const m of s.matchAll(MARK)) {
    out.push(s.slice(at, m.index));
    at = m.index + m[0].length;
    const url = m[5] ?? m[6];
    if (m[1] !== undefined) out.push(el("code", {}, m[1]));
    else if (m[2]) out.push(el("strong", {}, ...inline(m[2])));
    else if (m[3]) out.push(el("em", {}, m[3]));
    else if (SAFE.test(url)) out.push(el("a", { href: url, rel: "external noreferrer", target: "_blank" }, m[4] ?? "EUR-Lex"));
    else out.push(m[0]);
  }
  out.push(s.slice(at));
  return out.filter((x) => x !== "");
}

export function render(md: string): HTMLElement[] {
  return md.split(/\n{2,}/).filter((b) => b.trim()).map((block) => {
    const lines = block.trim().split("\n");
    const head = lines[0].match(/^(#{1,3}) (.*)$/);
    if (head) return el(`h${head[1].length}` as "h1", {}, ...inline(head[2]));
    if (lines[0].startsWith("> ")) return el("blockquote", {}, ...inline(lines.map((l) => l.slice(2)).join(" ")));
    if (lines[0].startsWith("- ")) return el("ul", {}, ...lines.map((l) => el("li", {}, ...inline(l.slice(2)))));
    if (/^1\. /.test(lines[0])) return el("ol", {}, ...lines.map((l) => el("li", {}, ...inline(l.replace(/^\d+\. /, "")))));
    if (lines[0].startsWith("|")) {
      const cells = (l: string): string[] => l.split("|").slice(1, -1).map((c) => c.trim());
      return el("table", {}, el("thead", {}, el("tr", {}, ...cells(lines[0]).map((c) => el("th", { scope: "col" }, c)))), el("tbody", {}, ...lines.slice(2).map((l) => el("tr", {}, ...cells(l).map((c) => el("td", {}, ...inline(c)))))));
    }
    return el("p", {}, ...inline(lines.join(" ")));
  });
}
