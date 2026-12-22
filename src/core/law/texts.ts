import raw from "./texts.json" with { type: "json" };
import type { Bi, Lang } from "../types.ts";

/** Texts read in the official French versions on the date given by `read_on`. The only source of an article number, a wording or a date. */
export interface LawText {
  id: string;
  instrument: string;
  article: string;
  paragraph: string;
  title_fr: string;
  title_en: string;
  extract_fr: string;
  paraphrase_fr: string;
  paraphrase_en: string;
  applies_to: string[];
  condition: string;
  applies_from: string;
  source_url: string;
  read_on: string;
  status: string;
}

const TEXTS = new Map((raw as LawText[]).map((t) => [t.id, t]));

export function law(id: string): LawText {
  const t = TEXTS.get(id);
  if (!t || t.status !== "read") throw new Error(`Text not read, so not cited: ${id}`);
  return t;
}

export const allTexts = (): LawText[] => [...TEXTS.values()];
export const isGdpr = (t: LawText): boolean => t.id.startsWith("GDPR");

/** « 26(5) », « Annexe III, 4(a) », « 5(1)(f) ». Built from the fields read, never typed. */
export function ref(t: LawText, lang: Lang = "fr"): string {
  if (t.id.startsWith("AIA-A3-")) return `${lang === "fr" ? "Annexe" : "Annex"} III, ${t.paragraph}`;
  const m = t.paragraph.match(/^(\d+(?: bis| ter)?)(\([^)]*\))?/);
  return m ? `${t.article}(${m[1]})${m[2] && !m[2].includes("alin") ? m[2] : ""}` : t.article;
}

export const title = (t: LawText): Bi => ({ fr: t.title_fr, en: t.title_en });
export const said = (t: LawText): Bi => ({ fr: t.paraphrase_fr, en: t.paraphrase_en });
