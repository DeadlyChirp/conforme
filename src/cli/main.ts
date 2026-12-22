#!/usr/bin/env node
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { check, parseDeclaration } from "../core/check.ts";
import { isReadable, MAX_BYTES, scan } from "../core/detect/scan.ts";
import { draft, NOTICE, toInventory, toMarkdown } from "../core/dossier/dossier.ts";
import { PURPOSES } from "../core/law/purposes.ts";
import type { Lang, Role, SourceFile } from "../core/types.ts";
import { diskTrees } from "./trees.ts";

const HELP = `conforme: finds where a repository uses AI and drafts an AI Act and GDPR dossier.
${NOTICE.en}

  conforme scan <path> [--purpose <id>] [--role provider|deployer|both] [--format md|json] [--lang fr|en] [--out <file>]
  conforme check <path> [--config conforme.yml] [--lang fr|en]

Without --purpose, only the uses of AI are listed: the points depend on what the code is for.
Purposes: ${PURPOSES.map((p) => p.id).join(", ")}
Exit codes: 0 done, 1 a use of AI is not declared (check), 2 wrong arguments or unreadable file.`;

async function walk(root: string): Promise<SourceFile[]> {
  if ((await stat(root)).isFile()) return [{ path: basename(root), text: await readFile(root, "utf8") }];
  const files: SourceFile[] = [];
  const go = async (dir: string): Promise<void> => {
    for (const e of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = join(dir, e.name);
      const path = relative(root, full).replaceAll("\\", "/");
      if (e.isDirectory()) {
        if (!e.name.startsWith(".") && isReadable(`${path}/x.py`)) await go(full);
      } else if (e.isFile() && isReadable(path) && (await stat(full)).size <= MAX_BYTES) files.push({ path, text: await readFile(full, "utf8") });
    }
  };
  await go(root);
  return files;
}

class Usage extends Error {}

async function main(argv: string[]): Promise<number> {
  const { values: v, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { purpose: { type: "string" }, role: { type: "string", default: "both" }, format: { type: "string", default: "md" }, lang: { type: "string", default: "fr" }, out: { type: "string" }, config: { type: "string" }, help: { type: "boolean", short: "h", default: false } },
  });
  const [command, path = "."] = positionals;
  if (v.help || !command) {
    console.log(HELP);
    return v.help ? 0 : 2;
  }
  if (!["scan", "check"].includes(command)) throw new Usage(`Unknown command: ${command}`);
  if (v.purpose !== undefined && !PURPOSES.some((p) => p.id === v.purpose)) throw new Usage(`Unknown purpose: ${v.purpose}. Known: ${PURPOSES.map((p) => p.id).join(", ")}`);
  if (!["provider", "deployer", "both"].includes(v.role)) throw new Usage(`Unknown role: ${v.role}`);
  if (!["md", "json"].includes(v.format)) throw new Usage(`Unknown format: ${v.format}`);
  if (!["fr", "en"].includes(v.lang)) throw new Usage(`Unknown language: ${v.lang}`);
  const root = resolve(path);
  const lang = v.lang as Lang;
  const result = await scan(diskTrees(), await walk(root).catch(() => Promise.reject(new Usage(`Cannot read: ${path}`))));

  if (command === "check") {
    const file = v.config ? resolve(v.config) : join(root, "conforme.yml");
    const text = await readFile(file, "utf8").catch(() => Promise.reject(new Usage(`Cannot read: ${file}`)));
    const report = check(result.findings, parseDeclaration(text), lang);
    console.log(report.text);
    if (process.env.GITHUB_ACTIONS) for (const f of report.undeclared) console.log(`::error file=${f.file},line=${f.line},title=Conforme::${report.message}`);
    return report.undeclared.length ? 1 : 0;
  }

  const source = { name: basename(root), filesRead: result.filesRead };
  const d = v.purpose === undefined ? undefined : draft(source, result.findings, v.purpose, v.role as Role, new Date());
  const output = v.format === "json" ? JSON.stringify({ notice: NOTICE[lang], purpose: v.purpose ?? null, role: v.role, filesRead: result.filesRead, skipped: result.skipped, findings: result.findings, items: d?.assessment.items.map((i) => ({ text: i.text.id, from: i.text.applies_from, inForce: i.inForce, when: i.when[lang], evidence: i.evidence })), questions: d?.assessment.questions.map((q) => ({ id: q.id, to: q.to, ask: q.ask[lang], evidence: q.evidence })) }, null, 2) : d ? toMarkdown(d, lang) : toInventory(source, result.findings, lang);
  if (v.out) await writeFile(v.out, output);
  else console.log(output);
  return 0;
}

main(process.argv.slice(2)).then(
  (code) => (process.exitCode = code),
  (e: Error) => {
    console.error(e instanceof Usage || (e as { code?: string }).code?.startsWith("ERR_PARSE_ARGS") ? `${e.message}\n\n${HELP}` : e.stack);
    process.exitCode = 2;
  },
);
