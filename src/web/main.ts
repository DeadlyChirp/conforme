import "./style.css";
import { LIMITS, NOTICE, OUTSIDE } from "../core/dossier/dossier.ts";
import evaluation from "../data/eval.json" with { type: "json" };
import guard from "../data/guard.json" with { type: "json" };
import { $, el, lang, say, t } from "./dom.ts";
import { startHero } from "./hero.ts";

document.documentElement.lang = lang;
document.title = say(t.htmlTitle);
for (const e of document.querySelectorAll<HTMLElement>("[data-t]")) {
  const key = e.dataset.t!;
  e.textContent = say(key === "notice" ? NOTICE[lang] : (t as unknown as Record<string, string>)[key]);
}
for (const a of document.querySelectorAll<HTMLElement>("[data-lang]")) if (a.dataset.lang === lang) a.setAttribute("aria-current", "page");
$(".lang").setAttribute("aria-label", t.lang);

startHero();

/* The guard: files and output stored by scripts/guard.ts */
const source = (text: string, mark?: number): HTMLElement => {
  const pre = el("pre", { class: "src", tabindex: 0 });
  text.trimEnd().split("\n").forEach((line, i) => pre.append(i + 1 === mark ? el("mark", {}, line) : line, "\n"));
  return pre;
};
const run = guard[lang];
$("#guard-body").append(
  el("div", { class: "pair" }, el("div", {}, el("h3", {}, say(t.declared)), source(guard.config)), el("div", {}, el("h3", {}, say(t.added)), source(guard.added, guard.line))),
  el("div", { class: "out" }, el("h3", {}, say(t.output(run.code))), el("pre", { class: "src", tabindex: 0 }, `$ ${run.command}\n\n${run.output}`), el("p", { class: "note" }, say(t.guardNote))),
);

/* Limits and measures */
const e = evaluation.heldOut;
const share = (x: number | null): string => new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-GB", { style: "percent", maximumFractionDigits: 0 }).format(x ?? 0);
$("#limits-body").append(
  el("div", {}, el("ul", {}, ...[...LIMITS.map((l) => l[lang]), OUTSIDE[lang], ...t.notDone].map((l) => el("li", {}, say(l))))),
  el(
    "div",
    {},
    el("h3", {}, say(t.measured)),
    el("p", {}, say(t.measuredIntro(e.files, e.nothing))),
    el("p", {}, say(t.rates(share(e.precision), share(e.recall)))),
    el(
      "table",
      {},
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, say(t.table.family)), ...[t.table.right, t.table.wrong, t.table.missed].map((h) => el("th", { class: "n", scope: "col" }, h)))),
      el("tbody", {}, ...e.families.map((f) => el("tr", {}, el("td", {}, say(t.families[f.family])), ...[f.right, f.wrong, f.missed].map((n) => el("td", { class: "n" }, String(n)))))),
      el("tfoot", {}, el("tr", {}, el("td", {}, say(t.table.total)), ...[e.total.right, e.total.wrong, e.total.missed].map((n) => el("td", { class: "n" }, String(n))))),
    ),
  ),
);

/* The reader of repositories comes with its parser: loaded when the visitor gets near. */
const near = new IntersectionObserver((seen) => {
  if (!seen.some((s) => s.isIntersecting)) return;
  near.disconnect();
  void import("./repo.ts").then((m) => m.startRepo($("#repo-body")));
}, { rootMargin: "600px" });
near.observe($("#repo"));
