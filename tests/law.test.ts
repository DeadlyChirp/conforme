import { beforeAll, describe, expect, it } from "vitest";
import { diskTrees } from "../src/cli/trees.ts";
import { scan } from "../src/core/detect/scan.ts";
import { HERO_CODE, HERO_FILE } from "../src/core/hero.ts";
import { assess, byDate } from "../src/core/law/engine.ts";
import { PURPOSES, WHEEL } from "../src/core/law/purposes.ts";
import { QUESTIONS, RULES } from "../src/core/law/rules.ts";
import { allTexts, law, ref } from "../src/core/law/texts.ts";
import type { Finding, Role } from "../src/core/types.ts";

let hero: Finding[];
beforeAll(async () => {
  hero = (await scan(diskTrees(), [{ path: HERO_FILE, text: HERO_CODE }])).findings;
});
const NOW = new Date("2026-12-22T00:00:00Z");
const ids = (purpose: string, role: Role = "both", findings = hero, today = NOW) => assess(findings, purpose, role, today).items.map((i) => i.text.id);

describe("texts", () => {
  it("every rule, question, annex entry and ban points to a text that was read", () => {
    for (const id of [...RULES.map((r) => r.text), ...QUESTIONS.flatMap((q) => q.texts), ...PURPOSES.flatMap((p) => [p.annex, p.ban].filter((x) => x !== undefined))]) expect(law(id).status).toBe("read");
    expect(() => law("AIA-3-11")).toThrow(/not cited/);
  });
  it("writes references from the fields read", () => {
    const r = Object.fromEntries(allTexts().map((t) => [t.id, ref(t)]));
    expect(r).toMatchObject({ "AIA-5-1-f": "5(1)(f)", "AIA-5-1-b-bis": "5(1)(b bis)", "AIA-26-11": "26(11)", "AIA-A3-4-a": "Annexe III, 4(a)", "GDPR-44": "44", "GDPR-13-2-f": "13(2)(f)", "AIA-6-3-profiling": "6(3)", "AIA-5-1-bis": "5(1 bis)" });
    expect(ref(law("AIA-A3-4-a"), "en")).toBe("Annex III, 4(a)");
  });
  it("the dates of the 2026 amendment are the ones read", () => {
    expect(law("AIA-6-2").applies_from).toBe("2027-12-02");
    expect(law("AIA-111-4").applies_from).toBe("2026-12-02");
    expect(law("AIA-50-1").applies_from).toBe("2026-08-02");
    expect(law("AIA-5-1-f").applies_from).toBe("2025-02-02");
  });
});

describe("same twelve lines, five uses", () => {
  it("counts", () => {
    expect(WHEEL.map((w) => ids(w).length)).toEqual([1, 16, 37, 38, 1]);
  });
  it("spelling: only AI literacy, the rest is a question", () => {
    expect(ids("spelling")).toEqual(["AIA-4-1"]);
    expect(assess(hero, "spelling", "both", NOW).questions.map((q) => q.id)).toEqual(["role", "personal", "decision-other"]);
  });
  it("customers: transparency and GDPR, no high risk", () => {
    const got = ids("support");
    expect(got).toEqual(expect.arrayContaining(["AIA-50-1", "AIA-50-2", "GDPR-28-3", "GDPR-44"]));
    expect(got).not.toContain("AIA-6-2");
    expect(got).not.toContain("GDPR-22-1");
  });
  it("papers and CVs: their own line of Annex III", () => {
    expect(ids("grading")).toContain("AIA-A3-3-b");
    expect(ids("cv")).toContain("AIA-A3-4-a");
    expect(ids("cv")).not.toContain("AIA-A3-3-b");
    expect(ids("cv")).toContain("AIA-6-3-profiling");
    expect(ids("grading")).not.toContain("AIA-6-3-profiling");
  });
  it("emotion at work: one page, Article 5(1)(f)", () => {
    const a = assess(hero, "emotion", "both", NOW);
    expect(a.ban?.text.id).toBe("AIA-5-1-f");
    expect(a.items).toEqual([a.ban]);
    expect(a.questions.map((q) => q.id)).toEqual(["role", "ban-exception", "ban-biometric"]);
  });
  it("each item points to a line of the code", () => {
    for (const w of WHEEL) for (const i of assess(hero, w, "both", NOW).items) expect([3, 6, 9, 12]).toContain(i.evidence[0].line);
    const cv = assess(hero, "cv", "both", NOW).items;
    const line = (id: string) => cv.find((i) => i.text.id === id)?.evidence.map((e) => e.line);
    expect([line("GDPR-28-3"), line("AIA-6-2"), line("GDPR-6-1"), line("GDPR-22-1")]).toEqual([[3], [6], [9], [12]]);
  });
});

describe("role", () => {
  it("splits the duties of provider and deployer, with nothing lost", () => {
    const provider = ids("cv", "provider");
    const deployer = ids("cv", "deployer");
    expect(provider).toEqual(expect.arrayContaining(["AIA-9-1", "AIA-10-1", "AIA-11-1", "AIA-12-1", "AIA-13-1", "AIA-14-1", "AIA-15-1", "AIA-17-1", "AIA-18-1", "AIA-19-1"]));
    expect(provider.some((i) => i.startsWith("AIA-26"))).toBe(false);
    expect(deployer).toEqual(expect.arrayContaining(["AIA-26-1", "AIA-26-2", "AIA-26-5", "AIA-26-6", "AIA-26-9", "AIA-26-11"]));
    for (const id of ["AIA-9-1", "AIA-11-1", "AIA-12-1", "AIA-17-1"]) expect(deployer).not.toContain(id);
    expect(new Set([...provider, ...deployer])).toEqual(new Set(ids("cv")));
  });
  it("workers are informed only when workers are concerned", () => {
    expect(ids("monitoring", "deployer")).toContain("AIA-26-7");
    expect(ids("cv", "deployer")).not.toContain("AIA-26-7");
  });
  it("credit and insurance: fundamental rights impact assessment", () => {
    for (const p of ["credit", "insurance"]) expect(ids(p, "deployer")).toContain("AIA-27-1");
    expect(ids("cv", "deployer")).not.toContain("AIA-27-1");
    expect(assess(hero, "cv", "deployer", NOW).questions.map((q) => q.id)).toContain("public-body");
  });
});

describe("dates", () => {
  const force = (id: string, purpose: string, day: string) => assess(hero, purpose, "both", new Date(`${day}T12:00:00Z`)).items.find((i) => i.text.id === id)?.inForce;
  it("before, on the day, after", () => {
    expect(["2027-12-01", "2027-12-02", "2028-01-01"].map((d) => force("AIA-6-2", "cv", d))).toEqual([false, true, true]);
    expect(["2026-08-01", "2026-08-02"].map((d) => force("AIA-50-1", "support", d))).toEqual([false, true]);
    expect(["2018-05-24", "2018-05-25"].map((d) => force("GDPR-6-1", "support", d))).toEqual([false, true]);
  });
  it("the ban replaces the file only from its own date", () => {
    expect(assess(hero, "emotion", "both", new Date("2025-02-01")).ban).toBeUndefined();
    expect(assess(hero, "emotion", "both", new Date("2025-02-02")).ban).toBeDefined();
  });
  it("groups by date add up to the number of items, in order", () => {
    for (const p of PURPOSES) {
      const { items } = assess(hero, p.id, "both", NOW);
      const groups = byDate(items);
      expect(groups.reduce((n, g) => n + g.items.length, 0)).toBe(items.length);
      expect(groups.map((g) => g.date)).toEqual([...new Set(groups.map((g) => g.date))].sort());
    }
  });
  it("provider duties of Chapter III, sections 2 and 3, on 2 December 2027", () => {
    const cv = assess(hero, "cv", "provider", NOW).items;
    for (const id of ["AIA-9-1", "AIA-10-1", "AIA-11-1", "AIA-15-1", "AIA-17-1", "AIA-18-1"]) expect(cv.find((i) => i.text.id === id)).toMatchObject({ inForce: false, text: { applies_from: "2027-12-02" } });
  });
  it("Articles 43, 47, 48 and 72 are questions for the provider, never dated duties", () => {
    for (const p of PURPOSES) expect(ids(p.id).some((i) => /^AIA-(43|47|48|72)-/.test(i))).toBe(false);
    const of = (p: string, role: Role) => assess(hero, p, role, NOW).questions;
    expect(of("cv", "provider").flatMap((q) => q.texts.map((t) => t.id))).toEqual(expect.arrayContaining(["AIA-43-2", "AIA-47-1", "AIA-48-3", "AIA-72-1"]));
    expect(of("identify", "provider").flatMap((q) => q.texts.map((t) => t.id))).toContain("AIA-43-1");
    expect(of("cv", "deployer").map((q) => q.id)).not.toContain("conformity");
  });
  it("every question goes to the team or to the lawyer", () => {
    for (const p of PURPOSES) for (const q of assess(hero, p.id, "both", NOW).questions) expect(["team", "lawyer"]).toContain(q.to);
    expect(assess(hero, "cv", "both", NOW).questions.filter((q) => q.to === "lawyer").map((q) => q.id)).toEqual(["role", "conformity", "monitoring", "registration", "explanation"]);
  });
  it("information duties: collected from the person, or from elsewhere", () => {
    expect(ids("support")).toEqual(expect.arrayContaining(["GDPR-13-1", "GDPR-14-1"]));
    expect(RULES.find((r) => r.text === "GDPR-25-1")?.when.fr).toBe("si vous êtes responsable du traitement");
    expect(law("GDPR-35-3").paraphrase_fr).toContain("zone accessible au public");
  });
  it("Articles 49 and 86 are questions, never dated duties", () => {
    for (const p of PURPOSES) expect(ids(p.id).some((i) => i === "AIA-49" || i === "AIA-86-1")).toBe(false);
    const q = assess(hero, "cv", "both", NOW).questions.map((x) => x.id);
    expect(q).toEqual(expect.arrayContaining(["registration", "explanation"]));
  });
});

describe("evidence", () => {
  const without = (kind: string) => hero.filter((f) => f.kind !== kind);
  it("no use of AI, no file", () => {
    expect(assess([], "cv", "both", NOW)).toMatchObject({ items: [], questions: [] });
  });
  const AUTOMATED = ["GDPR-22-1", "GDPR-22-3", "GDPR-13-2-f", "GDPR-15-1-h", "GDPR-35-3"];
  it("the declared use is a decision about a person: Article 22 and the human question, even with no threshold in the code", () => {
    for (const p of ["cv", "grading", "credit", "insurance", "monitoring"]) {
      expect(ids(p, "both", without("decision"))).toEqual(expect.arrayContaining(AUTOMATED));
      const q = assess(without("decision"), p, "both", NOW).questions;
      expect(q.map((x) => x.id)).toContain("human-declared");
      expect(q.map((x) => x.id)).not.toContain("human");
      for (const i of [...assess(without("decision"), p, "both", NOW).items, ...q]) expect(i.evidence.length).toBeGreaterThan(0);
    }
    expect(assess(hero, "cv", "both", NOW).questions.map((q) => q.id)).toContain("human");
  });
  it("a use that is not a decision needs the threshold", () => {
    for (const id of AUTOMATED) {
      expect(ids("health", "both", without("decision"))).not.toContain(id);
      expect(ids("health")).toContain(id);
    }
  });
  it("a local model: no processor and no transfer", () => {
    const got = ids("cv", "both", hero.map((f) => (f.vendor ? { ...f, vendor: "local" } : f)));
    for (const id of ["GDPR-28-1", "GDPR-28-3", "GDPR-44"]) expect(got).not.toContain(id);
  });
  it("a publisher in France: a processor, but no transfer item", () => {
    const got = ids("cv", "both", hero.map((f) => (f.vendor ? { ...f, vendor: "mistral" } : f)));
    expect(got).toContain("GDPR-28-3");
    expect(got).not.toContain("GDPR-44");
  });
  it("a log adds the retention item", () => {
    const log: Finding = { ...hero[1], kind: "log", rule: "log", line: 11 };
    expect(ids("cv")).not.toContain("GDPR-5-1-e");
    expect(ids("cv", "both", [...hero, log])).toContain("GDPR-5-1-e");
  });
});
