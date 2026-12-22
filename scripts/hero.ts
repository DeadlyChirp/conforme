// Findings of the twelve lines, stored so that the wheel answers at once. tests/web.test.ts checks that a fresh scan gives the same.
import { writeFileSync } from "node:fs";
import { diskTrees } from "../src/cli/trees.ts";
import { scan } from "../src/core/detect/scan.ts";
import { HERO_CODE, HERO_FILE } from "../src/core/hero.ts";

const { findings } = await scan(diskTrees(), [{ path: HERO_FILE, text: HERO_CODE }]);
writeFileSync(new URL("../src/data/hero.json", import.meta.url), `${JSON.stringify(findings, null, 2)}\n`);
console.log(findings.length);
