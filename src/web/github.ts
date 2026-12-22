import { isReadable, isSecondary, MAX_BYTES } from "../core/detect/scan.ts";
import type { SourceFile } from "../core/types.ts";

export const MAX_FILES = 300;
export class ReadError extends Error {
  code: "address" | "missing" | "limit" | "network" | "empty";
  constructor(code: ReadError["code"]) {
    super(code);
    this.code = code;
  }
}

/** « https://github.com/o/r », « github.com/o/r/tree/x », « o/r ». */
export function parseAddress(s: string): { owner: string; repo: string; ref?: string } | undefined {
  const m = s.trim().replace(/\/+$/, "").match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?(?:\/tree\/([\w./-]+))?\/?$/);
  return m && !/^\.+$/.test(m[2]) ? { owner: m[1], repo: m[2], ref: m[3] } : undefined;
}

async function api<T>(path: string, signal: AbortSignal): Promise<T> {
  const r = await fetch(`https://api.github.com/repos/${path}`, { signal, headers: { Accept: "application/vnd.github+json" } }).catch((e: Error) => Promise.reject(e.name === "AbortError" ? e : new ReadError("network")));
  if (r.status === 403 || r.status === 429) throw new ReadError("limit");
  if (r.status === 404 || r.status === 422 || r.status === 409) throw new ReadError("missing");
  if (!r.ok) throw new ReadError("network");
  return (await r.json()) as T;
}

export interface Listing {
  name: string;
  commit: string;
  paths: string[];
  /** Readable files in the repository, before the cap. */
  total: number;
}

/** Two requests to the GitHub API: the commit, then its tree. */
export async function list(address: string, signal: AbortSignal): Promise<Listing> {
  const a = parseAddress(address);
  if (!a) throw new ReadError("address");
  const { sha } = await api<{ sha: string }>(`${a.owner}/${a.repo}/commits/${encodeURIComponent(a.ref ?? "HEAD")}`, signal);
  const { tree } = await api<{ tree: { path: string; type: string; size?: number }[] }>(`${a.owner}/${a.repo}/git/trees/${sha}?recursive=1`, signal);
  const paths = order(tree.filter((f) => f.type === "blob" && isReadable(f.path) && (f.size ?? 0) <= MAX_BYTES).map((f) => f.path));
  if (!paths.length) throw new ReadError("empty");
  return { name: `${a.owner}/${a.repo}`, commit: sha, paths: paths.slice(0, MAX_FILES), total: paths.length };
}

const SOUNDS_LIKE_AI = /(^|[/_.-])(ai|llm|gpt|openai|anthropic|claude|mistral|gemini|ollama|chat|agents?|prompts?|rag|embeddings?|models?|inference|face|vision)([/_.-]|$)/i;
/** Main code first, names that sound like AI before the others, tests and examples last. Only matters when the repository is larger than the cap. */
export const order = (paths: string[]): string[] => [...paths].sort((a, b) => Number(isSecondary(a)) - Number(isSecondary(b)) || Number(SOUNDS_LIKE_AI.test(b)) - Number(SOUNDS_LIKE_AI.test(a)) || a.split("/").length - b.split("/").length || a.localeCompare(b));

/** File contents, eight at a time, from the host GitHub gives for raw files. */
export async function* contents(l: Listing, signal: AbortSignal): AsyncGenerator<SourceFile> {
  const get = async (path: string): Promise<SourceFile> => {
    const r = await fetch(`https://raw.githubusercontent.com/${l.name}/${l.commit}/${path.split("/").map(encodeURIComponent).join("/")}`, { signal }).catch((e: Error) => Promise.reject(e.name === "AbortError" ? e : new ReadError("network")));
    if (r.status === 429) throw new ReadError("limit");
    return { path, text: r.ok ? await r.text() : "" };
  };
  for (let i = 0; i < l.paths.length; i += 8) yield* await Promise.all(l.paths.slice(i, i + 8).map(get));
}
