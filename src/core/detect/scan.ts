import type { Finding, Scan, SourceFile } from "../types.ts";
import { USE_KINDS } from "../types.ts";
import { analyse } from "./analyse.ts";
import { PACKAGES } from "./detectors.ts";
import { grammarOf, type Trees } from "./tree.ts";
import { VENDORS } from "./vendors.ts";

export const MAX_BYTES = 400_000;
const IGNORED = /(^|\/)(node_modules|\.git|\.venv|venv|site-packages|dist|build|out|vendor|third_party|__pycache__|\.next|coverage|\.tox|public\/assets)(\/|$)|\.min\.js$|\.bundle\.js$/;
const MANIFEST = /(^|\/)(package\.json|pyproject\.toml|requirements[\w.-]*\.(txt|in))$/;

/** Tests and examples are read last: they show how the code may be used, not what it does. */
export const isSecondary = (path: string): boolean => /(^|\/)(tests?|__tests__|spec|examples?|docs?|benchmarks?|scripts?)(\/)|(_test|\.test|\.spec)\.\w+$|(^|\/)test_[^/]+$/i.test(path);
export const isManifest = (path: string): boolean => MANIFEST.test(path) && !IGNORED.test(path);
export const isReadable = (path: string): boolean => !IGNORED.test(path) && (grammarOf(path) !== undefined || MANIFEST.test(path));

function manifest(file: SourceFile): Finding[] {
  const out: Finding[] = [];
  file.text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line.startsWith("#") || line.startsWith("//")) return;
    const name = file.path.endsWith("package.json") ? line.match(/^"([@\w./-]+)"\s*:\s*"[\^~<>=*\d]/)?.[1] : line.match(/^["']?([A-Za-z][\w.-]*)(\[[\w,\s-]*\])?["']?\s*($|[<>=~!;,"'])/)?.[1];
    const key = name?.toLowerCase().replaceAll("_", "-");
    const vendor = key && Object.hasOwn(PACKAGES, key) ? PACKAGES[key] : undefined;
    if (!vendor || out.some((o) => o.rule === `package-${key}`)) return;
    out.push({ rule: `package-${key}`, kind: "dependency", vendor, file: file.path, line: i + 1, endLine: i + 1, excerpt: line.slice(0, 180), confidence: "low", reason: { fr: `bibliothèque « ${name} » déclarée (${VENDORS[vendor].name})`, en: `library “${name}” declared (${VENDORS[vendor].name})` } });
  });
  return out;
}

export async function scanFile(trees: Trees, file: SourceFile): Promise<Finding[] | "size" | "syntax"> {
  if (file.text.length > MAX_BYTES) return "size";
  if (MANIFEST.test(file.path)) return manifest(file);
  const grammar = grammarOf(file.path);
  if (!grammar) return [];
  const root = await trees.parse(file.text, grammar);
  return root ? analyse(file, root) : "syntax";
}

export async function scan(trees: Trees, files: SourceFile[]): Promise<Scan> {
  const result: Scan = { findings: [], filesRead: 0, skipped: [] };
  for (const file of files) {
    const got = await scanFile(trees, file);
    if (typeof got === "string") result.skipped.push({ path: file.path, why: got });
    else {
      result.filesRead++;
      result.findings.push(...got);
    }
  }
  return result;
}

export const usesOf = (findings: Finding[]): Finding[] => findings.filter((f) => USE_KINDS.includes(f.kind));
