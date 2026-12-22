import type { Bi, Finding, Role } from "../types.ts";
import { USE_KINDS } from "../types.ts";
import { VENDORS } from "../detect/vendors.ts";
import { type Purpose, type Trait, purpose as findPurpose } from "./purposes.ts";
import { QUESTIONS, RULES, type Rule, type Sign } from "./rules.ts";
import { isGdpr, law, type LawText } from "./texts.ts";

export interface Evidence {
  file: string;
  line: number;
}
export interface Item {
  text: LawText;
  when: Bi;
  role?: Rule["role"];
  evidence: Evidence[];
  /** True when the date read is reached on the day asked. */
  inForce: boolean;
}
export interface Question {
  id: string;
  to: "team" | "lawyer";
  ask: Bi;
  texts: LawText[];
  evidence: Evidence[];
}
export interface Assessment {
  purpose: Purpose;
  role: Role;
  /** Set for an Article 5 practice: then it is the only item. */
  ban?: Item;
  items: Item[];
  questions: Question[];
  signs: Sign[];
}

const EEA = new Set(["FR", "DE", "NL"]);
const uniq = (list: Evidence[]): Evidence[] => list.filter((e, i) => list.findIndex((o) => o.file === e.file && o.line === e.line) === i);

export function signsOf(findings: Finding[]): Map<Sign, Evidence[]> {
  const signs = new Map<Sign, Evidence[]>();
  const raise = (s: Sign, f: Finding, line = f.line): void => {
    signs.set(s, [...(signs.get(s) ?? []), { file: f.file, line }]);
  };
  for (const f of findings) {
    if (USE_KINDS.includes(f.kind)) {
      raise("ai", f);
      const seat = VENDORS[f.vendor ?? ""]?.seat;
      if (seat && seat !== "local") {
        raise("vendor", f, f.clientLine);
        if (!EEA.has(seat)) raise("abroad", f, f.clientLine);
      }
      if (f.kind === "face" || f.kind === "emotion") raise("faces", f);
    }
    if (f.kind === "decision") raise("decision", f);
    if (f.kind === "log") raise("logs", f);
  }
  return signs;
}

/**
 * The rule engine. Same function for the wheel, the page and the command line.
 * `findings` comes from the code, `purposeId` and `role` from the person, `today` decides what already applies.
 */
export function assess(findings: Finding[], purposeId: string, role: Role, today: Date): Assessment {
  const purpose = findPurpose(purposeId);
  const signs = signsOf(findings);
  const day = today.toISOString().slice(0, 10);
  const uses = signs.get("ai") ?? [];
  const inputs = findings.filter((f) => USE_KINDS.includes(f.kind)).map((f) => ({ file: f.file, line: f.inputLine ?? f.line }));
  const plain = (n: Trait | Sign): boolean => signs.has(n as Sign) || (uses.length > 0 && purpose.traits.includes(n as Trait));
  const has = (n: Trait | Sign): boolean => (n === "judges" ? plain("decision") || plain("decides") : plain(n));
  const suits = (r?: Rule["role"]): boolean => !r || role === "both" || role === r;
  /** The line that raises a rule: what the code shows first, the call itself when only the purpose matters. */
  const evidenceFor = (needs: (Trait | Sign)[]): Evidence[] => {
    const own = needs.map((n) => (n === "judges" ? "decision" : n)).filter((n) => n !== "ai" && signs.has(n as Sign)).flatMap((n) => signs.get(n as Sign)!);
    return uniq(own.length ? own : needs.includes("personal") ? inputs : uses);
  };
  const item = (id: string, needs: (Trait | Sign)[], when: Bi, forRole?: Rule["role"]): Item => {
    const text = law(id);
    return { text, when, role: forRole, evidence: evidenceFor(needs), inForce: text.applies_from <= day };
  };

  const questions = QUESTIONS.filter((q) => suits(q.role) && q.needs.every(has) && !(q.not ?? []).some(has)).map((q) => ({ id: q.id, to: q.to, ask: q.ask, texts: q.texts.map(law), evidence: evidenceFor(q.needs) }));
  const result = { purpose, role, questions, signs: [...signs.keys()] };
  if (!uses.length) return { ...result, items: [], questions: [] };

  if (purpose.ban) {
    const ban = item(purpose.ban, ["prohibited"], { fr: "si le système lit l'émotion d'une personne au travail ou à l'école, hors raison médicale ou de sécurité", en: "if the system reads a person's emotion at work or in education, without a medical or safety reason" });
    if (ban.inForce) return { ...result, ban, items: [ban] };
  }

  const items: Item[] = [];
  for (const r of RULES) {
    if (!suits(r.role)) continue;
    if (!r.needs.every(has) || items.some((i) => i.text.id === r.text)) continue;
    items.push(item(r.text, r.needs, r.when, r.role));
    if (r.text === "AIA-6-2" && purpose.annex) items.push(item(purpose.annex, r.needs, r.when));
  }
  return { ...result, items: items.sort((a, b) => a.text.applies_from.localeCompare(b.text.applies_from) || Number(isGdpr(b.text)) - Number(isGdpr(a.text))) };
}

/** Items grouped by the date from which they apply, oldest first. The sizes add up to the number of items. */
export function byDate(items: Item[]): { date: string; inForce: boolean; items: Item[] }[] {
  const out: { date: string; inForce: boolean; items: Item[] }[] = [];
  for (const i of items) {
    const last = out.at(-1);
    if (last?.date === i.text.applies_from) last.items.push(i);
    else out.push({ date: i.text.applies_from, inForce: i.inForce, items: [i] });
  }
  return out;
}
