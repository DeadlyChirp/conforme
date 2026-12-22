// Scans the three pinned public repositories and stores the findings for the page.
// `node scripts/examples.ts` downloads each commit from GitHub into .cache/ (never committed) and writes public/examples/.
// Only the line shown as evidence is kept from each repository, 180 characters at most.
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { diskTrees } from "../src/cli/trees.ts";
import { isReadable, MAX_BYTES, scan, usesOf } from "../src/core/detect/scan.ts";
import type { SourceFile } from "../src/core/types.ts";
import { MAX_FILES, order } from "../src/web/github.ts";
import repos from "../eval/repos.json" with { type: "json" };

const out = fileURLToPath(new URL("../public/examples/", import.meta.url));
mkdirSync(out, { recursive: true });
const trees = diskTrees();
const index = [];
for (const r of repos) {
  const tree = (await (await fetch(`https://api.github.com/repos/${r.name}/git/trees/${r.commit}?recursive=1`)).json()) as { tree: { path: string; type: string; size: number }[] };
  const all = order(tree.tree.filter((f) => f.type === "blob" && isReadable(f.path) && f.size <= MAX_BYTES).map((f) => f.path));
  const paths = all.slice(0, MAX_FILES);
  const files: SourceFile[] = [];
  for (let i = 0; i < paths.length; i += 10)
    files.push(...(await Promise.all(paths.slice(i, i + 10).map(async (path) => {
      const res = await fetch(`https://raw.githubusercontent.com/${r.name}/${r.commit}/${path.split("/").map(encodeURIComponent).join("/")}`);
      if (!res.ok) throw new Error(`${r.name}/${path}: ${res.status}`);
      return { path, text: await res.text() };
    }))));
  const result = await scan(trees, files);
  // Read by hand: the corrections are written in eval/repos.json and shown in the example. The detectors are not touched.
  const review = "review" in r ? r.review : undefined;
  for (const x of review?.removed ?? []) {
    const hit = (f: (typeof result.findings)[number]): boolean => f.file === x.file && f.line === x.line && f.kind === x.kind && (!("topic" in x) || f.topic === x.topic);
    if (!result.findings.some(hit)) throw new Error(`${r.name}: nothing to remove at ${x.file}:${x.line}`);
    result.findings = result.findings.filter((f) => !hit(f) && !(x.kind === "llm" && f.file === x.file && f.of === x.line));
  }
  const head = { id: r.id, name: r.name, commit: r.commit, base: `https://github.com/${r.name}/blob/${r.commit}/`, licence: r.licence, purpose: r.purpose, readOn: r.readOn, filesRead: result.filesRead, filesTotal: all.length, ...(review && { review: { on: review.on, removed: review.removed.map((x) => x.why) } }) };
  index.push(head);
  writeFileSync(`${out}${r.id}.json`, `${JSON.stringify({ ...head, findings: result.findings }, null, 1)}\n`);
  console.log(r.name, `${result.filesRead}/${all.length} files`, `${usesOf(result.findings).length} uses`, `${result.findings.length} findings`);
  for (const f of result.findings.filter((x) => x.kind !== "dependency")) console.log(`  ${f.kind.padEnd(12)} ${f.confidence.padEnd(6)} ${f.file}:${f.line}  ${f.excerpt.slice(0, 110)}`);
}
writeFileSync(`${out}index.json`, `${JSON.stringify(index, null, 1)}\n`);
