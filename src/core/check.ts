import { parse } from "yaml";
import { usesOf } from "./detect/scan.ts";
import { VENDORS } from "./detect/vendors.ts";
import { typo } from "./dossier/dossier.ts";
import { PURPOSES } from "./law/purposes.ts";
import type { Finding, Lang, Role } from "./types.ts";

/** One entry of conforme.yml: the uses of AI the team has declared, with what they are for. */
export interface Declared {
  id: string;
  files: string[];
  vendor: string;
  purpose: string;
  role: Role;
}

/** `src/ai/**`, `src/*.py`, exact path. */
export const glob = (pattern: string): RegExp =>
  new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/?/g, "\u0000").replace(/\*/g, "[^/]*").replace(/\u0000/g, "(?:.*)")}$`);

export function parseDeclaration(text: string): Declared[] {
  const doc = parse(text) as { uses?: unknown } | null;
  if (!doc || !Array.isArray(doc.uses)) throw new Error("conforme.yml: `uses` must be a list");
  return doc.uses.map((raw: Record<string, unknown>, i: number) => {
    const files = typeof raw.files === "string" ? [raw.files] : raw.files;
    const where = `conforme.yml, use ${i + 1}`;
    if (typeof raw.id !== "string") throw new Error(`${where}: \`id\` is missing`);
    if (!Array.isArray(files) || !files.every((f) => typeof f === "string")) throw new Error(`${where}: \`files\` is missing`);
    if (typeof raw.vendor !== "string" || !Object.hasOwn(VENDORS, raw.vendor)) throw new Error(`${where}: unknown vendor ${String(raw.vendor)}. Known: ${Object.keys(VENDORS).join(", ")}`);
    if (!PURPOSES.some((p) => p.id === raw.purpose)) throw new Error(`${where}: unknown purpose ${String(raw.purpose)}. Known: ${PURPOSES.map((p) => p.id).join(", ")}`);
    if (!["provider", "deployer", "both"].includes(raw.role as string)) throw new Error(`${where}: \`role\` must be provider, deployer or both`);
    return { id: raw.id, files, vendor: raw.vendor, purpose: raw.purpose as string, role: raw.role as Role };
  });
}

export interface Report {
  undeclared: Finding[];
  /** Declared uses with no call left in the code. A warning, not a failure. */
  unused: Declared[];
  message: string;
  text: string;
}

export function check(findings: Finding[], declared: Declared[], lang: Lang): Report {
  const covers = (d: Declared, f: Finding): boolean => d.vendor === f.vendor && d.files.some((p) => glob(p).test(f.file));
  const uses = usesOf(findings);
  const undeclared = uses.filter((f) => !declared.some((d) => covers(d, f)));
  const unused = declared.filter((d) => !uses.some((f) => covers(d, f)));
  const fr = lang === "fr";
  const message = typo(fr ? "Cet appel à un modèle n'est pas déclaré dans conforme.yml. À quoi sert-il, et qui en décide ?" : "This call to a model is not declared in conforme.yml. What is it for, and who decides?", lang);
  const s = (n: number): string => (n > 1 ? "s" : "");
  const [n, no] = [uses.length, undeclared.length];
  const lines = [fr ? `${n} usage${s(n)} d'IA dans le code, ${n - no} déclaré${s(n - no)}, ${no} non déclaré${s(no)}.` : `${n} use${n === 1 ? "" : "s"} of AI in the code, ${n - no} declared, ${no} not declared.`];
  for (const f of undeclared) lines.push("", `${f.file}:${f.line}  ${VENDORS[f.vendor ?? ""]?.name ?? ""}${f.model ? `, ${f.model}` : ""}`, `  ${f.excerpt}`, `  ${message}`);
  for (const d of unused) lines.push("", fr ? `« ${d.id} » est déclaré, mais aucun appel correspondant n'a été trouvé.` : `“${d.id}” is declared, but no matching call was found.`);
  return { undeclared, unused, message, text: lines.map((l) => (l.startsWith("  ") ? l : typo(l, lang))).join("\n") };
}
