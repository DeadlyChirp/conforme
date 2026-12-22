import { readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { diskTrees } from "../src/cli/trees.ts";
import { check, glob, parseDeclaration } from "../src/core/check.ts";
import { scan } from "../src/core/detect/scan.ts";
import { draft, FORBIDDEN, NOTICE, toInventory, toMarkdown, typo } from "../src/core/dossier/dossier.ts";
import { HERO_CODE, HERO_FILE } from "../src/core/hero.ts";
import { PURPOSES } from "../src/core/law/purposes.ts";
import type { Finding, Lang, Role } from "../src/core/types.ts";
import { TEXT } from "../src/web/text.ts";

const NOW = new Date("2026-12-22T00:00:00Z");
const trees = diskTrees();
let hero: Finding[];
let all: Finding[];
beforeAll(async () => {
  hero = (await scan(trees, [{ path: HERO_FILE, text: HERO_CODE }])).findings;
  const files = ["py", "js"].flatMap((d) => readdirSync(new URL(`../eval/snippets/${d}`, import.meta.url)).map((n) => ({ path: `${d}/${n}`, text: readFileSync(new URL(`../eval/snippets/${d}/${n}`, import.meta.url), "utf8") })));
  all = (await scan(trees, files)).findings;
});
const source = { name: "exemple/depot", commit: "abc", base: "https://github.com/exemple/depot/blob/abc/", filesRead: 1 };

describe("the draft file", () => {
  it.each(["fr", "en"] as Lang[])("snapshot %s", (lang) => {
    expect(toMarkdown(draft(source, hero, "cv", "both", NOW), lang)).toMatchSnapshot();
  });
  it("opens and closes with the notice, in every use, role and language", () => {
    for (const p of PURPOSES) for (const role of ["provider", "deployer", "both"] as Role[]) for (const lang of ["fr", "en"] as Lang[]) {
      const md = toMarkdown(draft(source, all, p.id, role, NOW), lang);
      const notice = `> **${typo(NOTICE[lang], lang)}**`;
      expect(md.startsWith(notice)).toBe(true);
      expect(md.trimEnd().endsWith(notice)).toBe(true);
    }
    expect(NOTICE.fr).toContain("Brouillon à faire vérifier par un avocat");
  });
  it("never sounds like a verdict on a repository", () => {
    for (const p of PURPOSES) for (const role of ["provider", "deployer", "both"] as Role[]) for (const lang of ["fr", "en"] as Lang[]) expect(toMarkdown(draft(source, all, p.id, role, NOW), lang)).not.toMatch(FORBIDDEN);
    for (const lang of ["fr", "en"] as Lang[]) expect(JSON.stringify(TEXT[lang])).not.toMatch(FORBIDDEN);
    expect("Ce dépôt est en violation").toMatch(FORBIDDEN);
    expect("code non conforme").toMatch(FORBIDDEN);
  });
  it("links each use to the line and the commit", () => {
    expect(toMarkdown(draft(source, hero, "cv", "both", NOW), "fr")).toContain("[lire.py:6](https://github.com/exemple/depot/blob/abc/lire.py#L6)");
  });
  it("leaves the code it quotes as it is", () => {
    const quoted = hero.map((f) => ({ ...f, excerpt: "ask(row['cv'] ? 1 : 0)" }));
    expect(toMarkdown(draft(source, quoted, "cv", "both", NOW), "fr")).toContain("`ask(row['cv'] ? 1 : 0)`");
  });
  it("sets tests aside, and counts them", () => {
    const inTests = hero.map((f) => ({ ...f, file: "tests/test_lire.py" }));
    const d = draft(source, [...hero, ...inTests], "cv", "both", NOW);
    expect([d.uses.length, d.aside.length]).toEqual([1, 1]);
    expect(toMarkdown(d, "fr")).toContain("1 usage de plus dans les tests");
    expect(draft(source, inTests, "cv", "both", NOW).uses).toHaveLength(1);
  });
  it("declares nothing by itself: without a use, an inventory and no point", () => {
    const md = toInventory(source, hero, "fr");
    expect(md).toContain("Aucun usage n’est déclaré");
    expect(md).toContain("lire.py:6");
    expect(md).not.toMatch(/article|Points|Questions|Usage déclaré/);
    for (const lang of ["fr", "en"] as Lang[]) expect(toInventory(source, all, lang)).not.toMatch(FORBIDDEN);
  });
  it("says when the use was chosen by us, and what was removed by hand", () => {
    const md = toMarkdown(draft({ ...source, ours: true, review: { on: "2026-12-22", removed: [{ fr: "un appel", en: "a call" }] } }, hero, "cv", "both", NOW), "fr");
    expect(md).toContain("trier des CV, choisi par nous pour cet exemple");
    expect(md).toContain("Exemple relu à la main le 22 décembre 2026");
    expect(toMarkdown(draft(source, hero, "cv", "both", NOW), "fr")).not.toContain("choisi par nous");
  });
  it("marks each clue about data as to be confirmed, in the list and in the record", () => {
    const clue: Finding = { ...hero[0], rule: "data", kind: "data", topic: "candidate", line: 9 };
    const md = toMarkdown(draft(source, [...hero, clue], "cv", "both", NOW), "fr");
    expect(md).toContain("- candidatures, à confirmer");
    expect(md).toContain("candidatures (à confirmer)");
  });
  it("the CV example holds nothing of what was removed by hand", () => {
    const x = JSON.parse(readFileSync(new URL("../public/examples/resume-screening.json", import.meta.url), "utf8")) as { findings: Finding[]; review: { removed: unknown[] } };
    expect(x.review.removed).toHaveLength(2);
    expect(x.findings.some((f) => f.topic === "credit" || (f.file === "demo/interface.py" && f.line === 142))).toBe(false);
    expect(toMarkdown(draft(source, x.findings, "cv", "both", NOW), "fr")).not.toMatch(/revenus|interface\.py:14[24]/);
  });
  it("says so when nothing is found, without concluding", () => {
    expect(toMarkdown(draft(source, [], "cv", "both", NOW), "fr")).toContain("Cela ne prouve pas");
  });
});

describe("conforme.yml", () => {
  const yml = (vendor: string) => `uses:\n  - id: relecture\n    files: lire.py\n    vendor: ${vendor}\n    purpose: spelling\n    role: deployer\n`;
  it("accepts a declared call and stops an undeclared one", () => {
    expect(check(hero, parseDeclaration(yml("openai")), "fr").undeclared).toEqual([]);
    const report = check(hero, parseDeclaration(yml("mistral")), "fr");
    expect(report.undeclared.map((f) => f.line)).toEqual([6]);
    expect(report.unused.map((d) => d.id)).toEqual(["relecture"]);
    expect(report.text).toContain("1 usage d’IA dans le code, 0 déclaré, 1 non déclaré.");
  });
  it("explains a wrong file", () => {
    expect(() => parseDeclaration("uses: 3")).toThrow(/must be a list/);
    expect(() => parseDeclaration(yml("acme"))).toThrow(/unknown vendor acme/);
  });
  it("globs", () => {
    expect(glob("src/**").test("src/a/b.py")).toBe(true);
    expect(glob("src/*.py").test("src/a/b.py")).toBe(false);
    expect(glob("**/*.ts").test("a.ts")).toBe(true);
    expect(glob("a.py").test("aXpy")).toBe(false);
  });
});
