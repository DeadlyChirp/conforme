import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diskTrees } from "../src/cli/trees.ts";
import { isReadable, scan } from "../src/core/detect/scan.ts";
import { HERO_CODE, HERO_FILE } from "../src/core/hero.ts";
import { labelOf, unlabel } from "../src/core/score.ts";
import evaluation from "../src/data/eval.json" with { type: "json" };

const trees = diskTrees();
const find = async (path: string, text: string) => (await scan(trees, [{ path, text }])).findings;
const root = new URL("../eval/snippets/", import.meta.url);
const known = new Set((evaluation.workshop.errors as { file: string }[]).map((e) => e.file));

describe("labelled snippets", () => {
  for (const dir of ["py", "js"])
    for (const name of readdirSync(new URL(dir, root))) {
      // Known errors are published on the page. They are listed in src/data/eval.json and checked by `pnpm run eval --check`.
      if (known.has(`${dir}/${name}`)) continue;
      it(`${dir}/${name}`, async () => {
        const { text, labels } = unlabel(readFileSync(new URL(`${dir}/${name}`, root), "utf8"));
        expect((await find(name, text)).filter((f) => f.kind !== "import").map(labelOf).sort()).toEqual([...labels].sort());
      });
    }
});

describe("the twelve lines of the opening", () => {
  it("holds one call and one decision, with the model and the places", async () => {
    const f = await find(HERO_FILE, HERO_CODE);
    expect(HERO_CODE.trimEnd().split("\n")).toHaveLength(12);
    expect(f.map((x) => x.kind)).toEqual(["llm", "decision"]);
    expect(f[0]).toMatchObject({ line: 6, endLine: 10, inputLine: 9, clientLine: 3, model: "gpt-5-mini", vendor: "openai", confidence: "high" });
    expect(f[1]).toMatchObject({ line: 12, of: 6 });
  });
});

describe("details", () => {
  it("a base_url changes who receives the data", async () => {
    const code = (url: string) => `from openai import OpenAI\nc = OpenAI(base_url="${url}")\nc.chat.completions.create(model="m", messages=[])\n`;
    expect((await find("a.py", code("http://localhost:11434/v1")))[0].vendor).toBe("local");
    expect((await find("a.py", code("https://openrouter.ai/api/v1")))[0].vendor).toBe("openrouter");
    expect((await find("a.py", code("https://llm.example.org/v1")))[0].vendor).toBe("router");
  });
  it("follows a model kept on self and imported from a submodule", async () => {
    const f = await find("a.py", "from langchain_openai.chat_models import ChatOpenAI\n\nclass Bot:\n  def __init__(self):\n    self.llm = ChatOpenAI(model=\"m\")\n\n  def ask(self, messages):\n    return self.llm.invoke(messages)\n");
    expect(f.map((x) => [x.kind, x.vendor, x.line, x.clientLine])).toEqual([["llm", "openai", 8, 5]]);
  });
  it("follows langchain.llms and langchain.chat_models, called directly or through an agent", async () => {
    const direct = await find("a.py", "from langchain.llms import OpenAI\nllm = OpenAI(temperature=0.7)\nshow(llm(text))\n");
    expect(direct.map((x) => [x.kind, x.line])).toEqual([["llm", 3]]);
    const agent = await find("b.py", "from langchain.agents import initialize_agent\nfrom langchain.chat_models import ChatOpenAI\nagent = initialize_agent([], ChatOpenAI())\nagent.run(messages)\n");
    expect(agent.map((x) => [x.kind, x.line])).toEqual([["llm", 4]]);
  });
  it("an AI library with no call recognised is said, with its line", async () => {
    const f = await find("a.py", "import os\nimport anthropic\n\ndef go(client):\n    return client.ask(1)\n");
    expect(f.map((x) => [x.kind, x.line])).toEqual([["import", 2]]);
    expect(await find("a.ts", "import OpenAI from \"openai\";\nimport { x } from \"./openai\";\nexport const c = new OpenAI();\n")).toMatchObject([{ kind: "import", line: 1 }]);
    expect(await find("a.ts", "import type OpenAI from \"openai\";\n")).toEqual([]);
    expect(await find("a.py", "from anthropic import Anthropic\nAnthropic().messages.create(model=\"m\", max_tokens=1, messages=[])\n")).toMatchObject([{ kind: "llm" }]);
  });
  it("max(0, x) keeps a number in a range, max(scores) chooses", async () => {
    const code = (last: string) => `from openai import OpenAI\nc = OpenAI()\nscore = float(c.responses.create(model="m", input="x").output_text)\n${last}\n`;
    expect((await find("a.py", code("score = max(0, score)"))).map((x) => x.kind)).toEqual(["llm"]);
  });
  it("a host that only looks like a vendor is not that vendor", async () => {
    expect(await find("a.py", `import requests\nrequests.post("https://api.openai.com.example.org/v1", json={})\n`)).toEqual([]);
  });
  it("reads manifests by exact package name", async () => {
    const f = await find("package.json", `{\n  "dependencies": {\n    "openai": "^5.0.0",\n    "openai-look-alike": "^1.0.0"\n  }\n}`);
    expect(f.map((x) => [x.kind, x.line])).toEqual([["dependency", 3]]);
    expect((await find("requirements.txt", "# openai\nanthropic>=0.40\nrequests\n")).map((x) => x.line)).toEqual([2]);
  });
  it("broken code does not stop the scan, and a very large file is reported", async () => {
    expect(await find("a.py", "from openai import OpenAI\ndef (:\n  OpenAI().responses.create(model='m', input='x')\n")).toBeInstanceOf(Array);
    expect((await scan(trees, [{ path: "a.py", text: "x = 1\n".repeat(100_000) }])).skipped).toEqual([{ path: "a.py", why: "size" }]);
  });
  it("names that refer to each other many times do not slow the reading down", async () => {
    const chain = Array.from({ length: 60 }, (_, i) => `x${i + 1} = x${i} or x${i} or f(x${i}) or x${i + 1}`).join("\n");
    const start = performance.now();
    await find("a.py", `from openai import OpenAI\nx0 = OpenAI()\n${chain}\nx60.responses.create(model="m", input=x60)\n`);
    expect(performance.now() - start).toBeLessThan(3000);
  });
  it("leaves out installed and generated code", () => {
    expect(["src/a.py", "a.ts", "package.json"].every(isReadable)).toBe(true);
    expect(["node_modules/x/a.js", "dist/a.js", "a.min.js", "types.d.ts", "a.md"].some(isReadable)).toBe(false);
  });
});
