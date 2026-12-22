import { describe, expect, it } from "vitest";
import { diskTrees } from "../src/cli/trees.ts";
import { scan } from "../src/core/detect/scan.ts";
import { HERO_CODE, HERO_FILE } from "../src/core/hero.ts";
import stored from "../src/data/hero.json" with { type: "json" };
import { order, parseAddress } from "../src/web/github.ts";
import { TEXT } from "../src/web/text.ts";

describe("the page", () => {
  it("the stored findings of the twelve lines are those of a fresh scan", async () => {
    expect(JSON.parse(JSON.stringify((await scan(diskTrees(), [{ path: HERO_FILE, text: HERO_CODE }])).findings))).toEqual(stored);
  });
  it("reads GitHub addresses, and nothing else", () => {
    expect(parseAddress("https://github.com/a/b")).toEqual({ owner: "a", repo: "b", ref: undefined });
    expect(parseAddress("github.com/a/b.git")).toMatchObject({ repo: "b" });
    expect(parseAddress("a/b.js")).toMatchObject({ repo: "b.js" });
    expect(parseAddress("https://github.com/a/b/tree/main/")).toMatchObject({ ref: "main" });
    for (const bad of ["", "a", "https://example.org/a/b", "a/..", "https://github.com/a/b/issues/3", "javascript:alert(1)"]) expect(parseAddress(bad)).toBeUndefined();
  });
  it("reads the main code before tests and examples", () => {
    expect(order(["tests/a.py", "src/deep/b.py", "main.py", "examples/x.py"])).toEqual(["main.py", "src/deep/b.py", "examples/x.py", "tests/a.py"]);
  });
  it("French and English say the same things", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();
    expect(keys(TEXT.en)).toEqual(keys(TEXT.fr));
  });
});
