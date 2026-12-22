import type { Finding } from "./types.ts";

/** Labels live at the end of the line, `#@ llm log` or `//@ llm`. They are cut before the file is read by the tool. */
export function unlabel(text: string): { text: string; labels: Set<string> } {
  const labels = new Set<string>();
  const clean = text.split("\n").map((line, i) => {
    const m = line.match(/\s*(?:#|\/\/)@ (.+)$/);
    if (!m) return line;
    for (const l of m[1].trim().split(/\s+/)) labels.add(`${i + 1} ${l}`);
    return line.slice(0, m.index);
  });
  return { text: clean.join("\n"), labels };
}

const FAMILY: Record<string, string> = { llm: "call", endpoint: "call", embedding: "embedding", "vector-store": "vector store", "local-model": "local model", ml: "local model", face: "face and emotion", emotion: "face and emotion", tool: "agent tool", data: "personal data clue", decision: "output used to decide", log: "log" };
export const familyOf = (label: string): string => FAMILY[label.split(" ").at(-1)!.split(":")[0]];
export const labelOf = (f: Finding): string => `${f.line} ${f.kind}${f.kind === "data" ? `:${f.topic}` : ""}`;

export interface Tally {
  right: number;
  wrong: number;
  missed: number;
}
export const precision = (t: Tally): number | null => (t.right + t.wrong ? t.right / (t.right + t.wrong) : null);
export const recall = (t: Tally): number | null => (t.right + t.missed ? t.right / (t.right + t.missed) : null);
