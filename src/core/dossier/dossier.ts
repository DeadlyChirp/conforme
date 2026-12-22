import type { Bi, Finding, Lang, Role } from "../types.ts";
import { TOPICS } from "../detect/words.ts";
import { isSecondary, usesOf } from "../detect/scan.ts";
import { VENDORS } from "../detect/vendors.ts";
import { type Assessment, assess, byDate, type Evidence, type Item } from "../law/engine.ts";
import { isGdpr, law, type LawText, ref, said, title } from "../law/texts.ts";

export const NOTICE: Bi = {
  fr: "Brouillon à faire vérifier par un avocat. Ce n'est pas un avis juridique.",
  en: "Draft to be checked by a lawyer. This is not legal advice.",
};

export interface Source {
  /** « owner/name », folder name or file name. */
  name: string;
  commit?: string;
  /** Base of the links to the lines, for example https://github.com/o/r/blob/<sha>/ */
  base?: string;
  filesRead: number;
  filesTotal?: number;
  /** The use was chosen by us, for a stored example. */
  ours?: boolean;
  /** Stored example read by hand: what was taken out, and why. */
  review?: { on: string; removed: Bi[] };
}

export interface Dossier {
  source: Source;
  findings: Finding[];
  uses: Finding[];
  /** Uses seen only in tests, examples and scripts. Counted, not listed: they show how the code may be used. */
  aside: Finding[];
  /** AI libraries imported in a file where no call was recognised. */
  imports: Finding[];
  assessment: Assessment;
  data: { label: Bi; sensitive: boolean; findings: Finding[] }[];
  vendors: { id: string; name: string; seat: Bi; uses: Finding[] }[];
  today: Date;
}

const SEATS: Record<string, Bi> = {
  US: { fr: "éditeur aux États-Unis", en: "publisher in the United States" },
  CA: { fr: "éditeur au Canada", en: "publisher in Canada" },
  FR: { fr: "éditeur en France", en: "publisher in France" },
  DE: { fr: "éditeur en Allemagne", en: "publisher in Germany" },
  NL: { fr: "éditeur aux Pays-Bas", en: "publisher in the Netherlands" },
  local: { fr: "aucun envoi à un tiers vu dans le code", en: "nothing sent to a third party in the code read" },
  config: { fr: "éditeur ou région fixés par la configuration", en: "publisher or region set by the configuration" },
};

function inventoryOf(all: Finding[]): Pick<Dossier, "findings" | "uses" | "aside" | "imports"> {
  const main = all.filter((f) => !isSecondary(f.file));
  const findings = usesOf(main).length ? main : all;
  const uses = usesOf(findings);
  return { findings, uses, aside: usesOf(all).filter((u) => !uses.includes(u)), imports: findings.filter((f) => f.kind === "import") };
}

export function draft(source: Source, all: Finding[], purposeId: string, role: Role, today: Date): Dossier {
  const { findings, uses, aside, imports } = inventoryOf(all);
  const topics = new Map<string, Finding[]>();
  for (const f of findings) if (f.kind === "data" && f.topic) topics.set(f.topic, [...(topics.get(f.topic) ?? []), f]);
  const vendors = new Map<string, Finding[]>();
  for (const f of findings) if (f.vendor && (uses.includes(f) || f.kind === "vector-store")) vendors.set(f.vendor, [...(vendors.get(f.vendor) ?? []), f]);
  return {
    source,
    findings,
    uses,
    aside,
    imports,
    assessment: assess(findings, purposeId, role, today),
    data: TOPICS.filter((t) => topics.has(t.id)).map((t) => ({ label: t.label, sensitive: !!t.sensitive, findings: topics.get(t.id)! })),
    vendors: [...vendors].map(([id, u]) => ({ id, name: VENDORS[id].name, seat: SEATS[VENDORS[id].seat], uses: u })),
    today,
  };
}

export const WORDS = {
  title: { fr: "Dossier IA et données personnelles", en: "AI and personal data dossier" },
  purpose: { fr: "Usage déclaré", en: "Declared use" },
  role: { fr: "Rôle déclaré", en: "Declared role" },
  roles: {
    provider: { fr: "fournisseur", en: "provider" },
    deployer: { fr: "déployeur", en: "deployer" },
    both: { fr: "fournisseur et déployeur", en: "provider and deployer" },
  },
  inventory: { fr: "Où le code utilise l'IA", en: "Where the code uses AI" },
  data: { fr: "Données qui semblent entrer", en: "Data that seems to go in" },
  vendors: { fr: "Qui reçoit les données", en: "Who receives the data" },
  record: { fr: "Projet de fiche pour le registre", en: "Draft entry for the record of processing" },
  duties: { fr: "Points applicables sous condition", en: "Points that would apply, with their condition" },
  imports: { fr: "Imports d'IA vus, appel non trouvé", en: "AI imports seen, call not found" },
  team: { fr: "Questions pour l'équipe ou le DPO", en: "Questions for the team or the DPO" },
  questions: { fr: "Questions pour l'avocat", en: "Questions for the lawyer" },
  confirm: { fr: "à confirmer", en: "to be confirmed" },
  limits: { fr: "Ce que ce brouillon ne dit pas", en: "What this draft does not say" },
  ask: { fr: "à compléter", en: "to be completed" },
} satisfies Record<string, Bi | Record<string, Bi>>;

export const LIMITS: Bi[] = [
  { fr: "Le code montre où l'IA est appelée. Il ne montre pas à quoi elle sert : l'usage a été déclaré par une personne.", en: "The code shows where AI is called. It does not show what for: the use was declared by a person." },
  { fr: "Une bibliothèque n'est pas un système en service. Chaque point est écrit sous condition.", en: "A library is not a system in service. Every point is written with a condition." },
  { fr: "Seuls Python, JavaScript et TypeScript sont lus. Un appel caché derrière une bibliothèque inconnue n'est pas vu.", en: "Only Python, JavaScript and TypeScript are read. A call hidden behind an unknown library is not seen." },
  { fr: "Les données sont repérées par le nom des variables et le texte des consignes. Ce sont des indices.", en: "Data is spotted from variable names and prompt text. These are clues." },
];

export const lawSources = (lang: Lang): string => {
  const a = law("AIA-3-1");
  const g = law("GDPR-5-2");
  return lang === "fr"
    ? `Textes lus le ${day(a.read_on, lang)} : règlement (UE) 2024/1689 consolidé au 27 juillet 2026 (${a.source_url}) et règlement (UE) 2016/679 (${g.source_url}).`
    : `Texts read on ${day(a.read_on, lang)}: Regulation (EU) 2024/1689 as consolidated on 27 July 2026 (${a.source_url}) and Regulation (EU) 2016/679 (${g.source_url}).`;
};

export const day = (iso: string, lang: Lang): string => {
  const s = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
  return lang === "fr" ? s.replace(/^1 /, "1er ") : s;
};
export const since = (iso: string, inForce: boolean, lang: Lang): string => (lang === "fr" ? `${inForce ? "depuis le" : "à partir du"} ${day(iso, lang)}` : `${inForce ? "since" : "from"} ${day(iso, lang)}`);
export const cite = (t: LawText, lang: Lang): string => {
  const r = ref(t, lang);
  const name = isGdpr(t) ? (lang === "fr" ? "RGPD" : "GDPR") : lang === "fr" ? "Règlement IA" : "AI Act";
  return `${name}, ${/^(Ann)/.test(r) ? r.replace("Annexe", "annexe") : `article ${r}`}`;
};

/** What Article 16 asks of a provider and the list of points leaves out. */
export const OUTSIDE: Bi = {
  fr: `Hors de la liste, pour le fournisseur (${cite(law("AIA-16"), "fr")}) : son nom et son adresse sur le système, les mesures correctives, la coopération avec les autorités, l'accessibilité. Hors de la liste aussi : le signalement des incidents graves (${cite(law("AIA-73-1"), "fr")}).`,
  en: `Left out of the list, for the provider (${cite(law("AIA-16"), "en")}): its name and address on the system, corrective measures, cooperation with the authorities, accessibility. Also left out: the reporting of serious incidents (${cite(law("AIA-73-1"), "en")}).`,
};

/** French typography: narrow no-break space before double punctuation. */
export const typo = (s: string, lang: Lang): string => (lang === "fr" ? s.replace(/ ([;!?»])/g, "\u202f$1").replace(/ :/g, "\u00a0:").replace(/« /g, "«\u202f").replace(/'/g, "’") : s.replace(/'/g, "’"));

/** Lines listed in the inventory before the rest is counted. */
const MOST = 40;

/** Small writer shared by the inventory and the draft. */
function writer(source: Source, lang: Lang) {
  const L: string[] = [];
  const t = (b: Bi): string => b[lang];
  const colon = lang === "fr" ? " :" : ":";
  const at = (e: Evidence): string => (source.base ? `[${e.file}:${e.line}](${source.base}${encodeURI(e.file)}#L${e.line})` : `\`${e.file}:${e.line}\``);
  const p = (...s: string[]): void => void L.push(...s, "");
  // Code between backquotes and link targets stay as they are in the repository
  const text = (): string => L.join("\n").split(/(`[^`\n]*`|\]\([^)\s]*\))/).map((part, i) => (i % 2 ? part : typo(part, lang))).join("").replace(/\n{3,}/g, "\n\n");
  const facts = [
    ...(source.commit ? [`- Commit${colon} \`${source.commit}\``] : []),
    `- ${lang === "fr" ? "Fichiers lus" : "Files read"}${colon} ${source.filesRead}${source.filesTotal && source.filesTotal > source.filesRead ? ` / ${source.filesTotal}` : ""}`,
  ];
  return { t, colon, at, p, text, facts };
}

function writeUses(w: ReturnType<typeof writer>, d: Pick<Dossier, "uses" | "aside" | "imports">, lang: Lang): void {
  const { t, colon, at, p } = w;
  p(`## ${t(WORDS.inventory)} (${d.uses.length})`);
  if (!d.uses.length) p(lang === "fr" ? "Aucun appel à un modèle trouvé dans les fichiers lus. Cela ne prouve pas qu'il n'y en a pas." : "No call to a model found in the files read. This does not prove there is none.");
  else p(...d.uses.slice(0, MOST).map((u) => `- ${at(u)} ${u.model ? `\`${u.model}\`, ` : ""}${t(u.reason)}${colon} \`${u.excerpt.replaceAll("`", "'")}\``));

  const more = d.uses.length - MOST;
  if (more > 0) p(lang === "fr" ? `Et ${more} autres dans le même code.` : `And ${more} more in the same code.`);
  if (d.aside.length) p(lang === "fr" ? `${d.aside.length} usage${d.aside.length > 1 ? "s" : ""} de plus dans les tests, les exemples et les scripts, laissé${d.aside.length > 1 ? "s" : ""} de côté.` : `${d.aside.length} more use${d.aside.length > 1 ? "s" : ""} in tests, examples and scripts, set aside.`);

  if (d.imports.length) {
    p(`## ${t(WORDS.imports)} (${d.imports.length})`);
    p(...d.imports.slice(0, MOST).map((u) => `- ${at(u)}${colon} \`${u.excerpt.replaceAll("`", "'")}\``));
    if (d.imports.length > MOST) p(lang === "fr" ? `Et ${d.imports.length - MOST} autres.` : `And ${d.imports.length - MOST} more.`);
  }
}

/** What the code shows, before anyone has said what it is for: no point, no question, no draft. */
export function toInventory(source: Source, all: Finding[], lang: Lang): string {
  const w = writer(source, lang);
  w.p(`# ${lang === "fr" ? "Usages d'IA dans" : "Uses of AI in"} ${source.name}`);
  w.p(...w.facts);
  w.p(lang === "fr" ? "**Aucun usage n'est déclaré.** Dites à quoi sert ce code : les points et les questions en dépendent." : "**No use has been declared.** Say what this code is for: the points and the questions depend on it.");
  writeUses(w, inventoryOf(all), lang);
  w.p(`> **${w.t(NOTICE)}**`);
  return w.text();
}

export function toMarkdown(d: Dossier, lang: Lang): string {
  const a = d.assessment;
  const w = writer(d.source, lang);
  const { t, colon, at, p } = w;
  const seen = (list: Evidence[]): string => list.slice(0, 4).map(at).join(", ") + (list.length > 4 ? (lang === "fr" ? ` et ${list.length - 4} autres` : ` and ${list.length - 4} more`) : "");
  p(`> **${t(NOTICE)}**`);
  p(`# ${t(WORDS.title)}${colon} ${d.source.name}`);
  p(
    `- ${t(WORDS.purpose)}${colon} ${t(a.purpose.label)}${d.source.ours ? (lang === "fr" ? ", choisi par nous pour cet exemple" : ", chosen by us for this example") : ""}`,
    `- ${t(WORDS.role)}${colon} ${t(WORDS.roles[a.role])}`,
    ...w.facts,
    `- ${lang === "fr" ? "Établi le" : "Drafted on"} ${day(d.today.toISOString().slice(0, 10), lang)}`,
  );

  if (d.source.review) {
    p(lang === "fr" ? `Exemple relu à la main le ${day(d.source.review.on, lang)}. Retiré de la sortie de l'outil :` : `Example read by hand on ${day(d.source.review.on, lang)}. Taken out of the tool's output:`);
    p(...d.source.review.removed.map((x) => `- ${t(x)}`));
  }

  writeUses(w, d, lang);

  p(`## ${t(WORDS.data)}`);
  if (!d.data.length) p(lang === "fr" ? "Aucun indice dans les noms ou les consignes. À vérifier avec l'équipe." : "No clue in names or prompts. To be checked with the team.");
  else p(...d.data.map((x) => `- ${t(x.label)}${x.sensitive ? (lang === "fr" ? " (catégorie particulière possible)" : " (possible special category)") : ""}, ${t(WORDS.confirm)}${colon} ${seen(x.findings)}`));

  p(`## ${t(WORDS.vendors)}`);
  p(...(d.vendors.length ? d.vendors.map((v) => `- ${v.id === "local" && lang === "en" ? "The machine that runs the code" : v.name}, ${t(v.seat)}. ${lang === "fr" ? "Région réelle à confirmer." : "Actual region to be confirmed."} ${seen(v.uses)}`) : [`- ${t(WORDS.ask)}`]));

  for (const [to, label] of [["team", WORDS.team], ["lawyer", WORDS.questions]] as const) {
    const list = a.questions.filter((q) => q.to === to);
    if (!list.length) continue;
    p(`## ${t(label)} (${list.length})`);
    p(...list.map((q, i) => `${i + 1}. ${t(q.ask)} (${q.texts.map((x) => cite(x, lang)).join(" ; ")}) ${seen(q.evidence)}`));
  }

  const points = (list: Item[]): void => {
    for (const g of byDate(list)) {
      const when = since(g.date, g.inForce, lang);
      p(`### ${when[0].toUpperCase()}${when.slice(1)} (${g.items.length})`);
      p(...g.items.map((i) => `- **${cite(i.text, lang)}**, ${t(i.when)}. ${t(title(i.text))}${colon} ${neutral(t(said(i.text)))} ${lang === "fr" ? "Lignes" : "Lines"}${colon} ${seen(i.evidence)}`));
    }
  };
  p(`## ${t(WORDS.duties)} (${a.items.length})`);
  if (a.ban)
    p(lang === "fr" ? "Avec cet usage, le dossier se réduit à une question : le règlement range cette pratique parmi les interdictions, sauf exception." : "With this use, the file comes down to one question: the regulation lists this practice among the bans, subject to an exception.", "", `> ${a.ban.text.extract_fr}`);
  if (a.items.some((i) => i.text.id === "AIA-17-1")) p(t(OUTSIDE));
  points(a.items);

  if (a.items.some((i) => i.text.id === "GDPR-30-1")) {
    const ask = `*${t(WORDS.ask)}*`;
    p(`## ${t(WORDS.record)}`);
    const rows: [string, string][] =
      lang === "fr"
        ? [["Finalité", t(a.purpose.label)], ["Personnes et données", d.data.map((x) => `${t(x.label)} (${t(WORDS.confirm)})`).join(", ") || ask], ["Destinataires", d.vendors.map((v) => v.name).join(", ") || ask], ["Transferts hors de l'EEE", d.vendors.some((v) => v.id !== "local") ? "à vérifier avec chaque fournisseur" : ask], ["Durée de conservation", ask], ["Mesures de sécurité", ask], ["Base légale", ask]]
        : [["Purpose", t(a.purpose.label)], ["People and data", d.data.map((x) => `${t(x.label)} (${t(WORDS.confirm)})`).join(", ") || ask], ["Recipients", d.vendors.map((v) => v.name).join(", ") || ask], ["Transfers outside the EEA", d.vendors.some((v) => v.id !== "local") ? "to be checked with each provider" : ask], ["Retention", ask], ["Security measures", ask], ["Legal basis", ask]];
    p(lang === "fr" ? "| Rubrique | Projet |" : "| Heading | Draft |", "|---|---|", ...rows.map(([k, v]) => `| ${k} | ${v} |`));
  }
  p(`## ${t(WORDS.limits)}`);
  p(...LIMITS.map((x) => `- ${t(x)}`));
  p(lawSources(lang));
  p(`> **${t(NOTICE)}**`);
  return w.text();
}

/** Words that would sound like a verdict on a repository. They are kept out of every generated text, and a test checks it. */
export const FORBIDDEN = /\b(violations?|infractions?|non[ -]conformes?|illégal\w*|illegal\w*|non[ -]compliant|breach\w*|infringement\w*)\b/i;
const neutral = (s: string): string => (FORBIDDEN.test(s) ? "" : s);
