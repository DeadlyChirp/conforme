import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (...args: string[]) => {
  const r = spawnSync(process.execPath, ["src/cli/main.ts", ...args], { cwd: root, encoding: "utf8", timeout: 40_000, input: "", env: { ...process.env, GITHUB_ACTIONS: "" } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

describe("command line", () => {
  it("scan writes the draft in Markdown, exit 0", () => {
    const r = run("scan", "fixtures/declared", "--purpose", "support", "--role", "deployer");
    expect(r.code).toBe(0);
    expect(r.out).toContain("Brouillon à faire vérifier par un avocat");
    expect(r.out).toContain("src/answer.py:7");
  });
  it("scan --format json", () => {
    const j = JSON.parse(run("scan", "fixtures/declared", "--purpose", "cv", "--format", "json", "--lang", "en").out);
    expect(j.findings.length).toBeGreaterThan(0);
    expect(j.notice).toMatch(/Draft/);
    expect(j.items.every((i: { evidence: unknown[] }) => i.evidence.length > 0)).toBe(true);
  });
  it("check: 0 when all is declared, 1 with the line when it is not", () => {
    const bare = run("scan", "fixtures/declared").out;
    expect(bare).toContain("Aucun usage n’est déclaré");
    expect(bare).not.toContain("Points applicables");
    expect(run("check", "fixtures/declared").code).toBe(0);
    const r = run("check", "fixtures/undeclared");
    expect(r.code).toBe(1);
    expect(r.out).toContain("src/triage.ts:5");
  });
  it("2 for wrong arguments", () => {
    expect(run("scan", "no-such-folder").code).toBe(2);
    expect(run("scan", ".", "--purpose", "world-peace").code).toBe(2);
    expect(run("dance").code).toBe(2);
    expect(run("scan", ".", "--nope").code).toBe(2);
    expect(run("check", "src").code).toBe(2);
    expect(run("--help").code).toBe(0);
  });
});
