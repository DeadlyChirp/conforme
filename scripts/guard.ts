// Runs `conforme check` on fixtures/undeclared in both languages and stores what it prints for the page.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (lang: string) => {
  const args = ["check", "fixtures/undeclared", "--lang", lang];
  const r = spawnSync(process.execPath, ["src/cli/main.ts", ...args], { cwd: root, encoding: "utf8", timeout: 40_000, input: "", env: { ...process.env, GITHUB_ACTIONS: "" } });
  return { command: `conforme ${args.join(" ")}`, code: r.status ?? -1, output: r.stdout.trimEnd() };
};
const read = (path: string): string => readFileSync(`${root}fixtures/undeclared/${path}`, "utf8").replaceAll("\r\n", "\n");
const fr = run("fr");
const result = { config: read("conforme.yml"), added: read("src/triage.ts"), line: Number(fr.output.match(/triage\.ts:(\d+)/)?.[1]), fr, en: run("en") };
writeFileSync(`${root}src/data/guard.json`, `${JSON.stringify(result, null, 2)}\n`);
console.log(fr.output, fr.code);
