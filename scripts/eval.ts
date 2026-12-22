// Precision and recall by family of detectors. `node scripts/eval.ts` rewrites src/data/eval.json, `--check` only compares.
// eval/snippets was used to fix the detectors. eval/held-out was written after those fixes and is only measured, never used to correct.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { diskTrees } from "../src/cli/trees.ts";
import { scan } from "../src/core/detect/scan.ts";
import { familyOf, labelOf, precision, recall, type Tally, unlabel } from "../src/core/score.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const trees = diskTrees();

async function measure(set: string) {
  const tallies = new Map<string, Tally>();
  const errors: { file: string; label: string; kind: "wrong" | "missed" }[] = [];
  let files = 0;
  let nothing = 0;
  for (const dir of ["js", "py"])
    for (const name of readdirSync(`${root}eval/${set}/${dir}`).sort()) {
      const { text, labels } = unlabel(readFileSync(`${root}eval/${set}/${dir}/${name}`, "utf8"));
      files++;
      if (!labels.size) nothing++;
      const { findings } = await scan(trees, [{ path: `${dir}/${name}`, text }]);
      const got = new Set(findings.filter((f) => f.kind !== "import").map(labelOf));
      for (const l of new Set([...got, ...labels])) {
        const t = tallies.get(familyOf(l)) ?? { right: 0, wrong: 0, missed: 0 };
        tallies.set(familyOf(l), t);
        if (got.has(l) && labels.has(l)) t.right++;
        else {
          t[got.has(l) ? "wrong" : "missed"]++;
          errors.push({ file: `${dir}/${name}`, label: l, kind: got.has(l) ? "wrong" : "missed" });
        }
      }
    }
  const families = [...tallies].map(([family, t]) => ({ family, ...t })).sort((a, b) => b.right + b.missed - a.right - a.missed || a.family.localeCompare(b.family));
  const total = families.reduce<Tally>((s, t) => ({ right: s.right + t.right, wrong: s.wrong + t.wrong, missed: s.missed + t.missed }), { right: 0, wrong: 0, missed: 0 });
  console.log(`\neval/${set}: ${files} files, ${nothing} with nothing to find`);
  console.table(families);
  console.log({ ...total, precision: precision(total), recall: recall(total) });
  for (const e of errors) console.log(`${e.kind}  ${e.file}:${e.label}`);
  return { files, nothing, families, total, precision: precision(total), recall: recall(total), errors };
}

const result = { workshop: await measure("snippets"), heldOut: await measure("held-out") };
const file = `${root}src/data/eval.json`;
const json = `${JSON.stringify(result, null, 2)}\n`;
if (process.argv.includes("--check")) {
  if (readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== json) {
    console.error("src/data/eval.json is out of date: run `pnpm run eval`");
    process.exitCode = 1;
  }
} else writeFileSync(file, json);
