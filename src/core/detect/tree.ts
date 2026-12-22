import { Language, Parser } from "web-tree-sitter";

/** A plain copy of the syntax tree. The WebAssembly tree is freed at once, and the analysis needs no tree-sitter type. */
export interface N {
  t: string;
  s: number;
  e: number;
  l: number;
  el: number;
  named: boolean;
  c: N[];
  f: Record<string, N>;
  p?: N;
}

export type Grammar = "python" | "javascript" | "typescript" | "tsx";

/** Reads a file of public/grammars. Given by the caller: disk in the CLI, fetch in the page. */
export type Loader = (file: string) => Promise<Uint8Array>;

const EXT: Record<string, Grammar> = { py: "python", js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript", ts: "typescript", mts: "typescript", cts: "typescript", tsx: "tsx" };

export const grammarOf = (path: string): Grammar | undefined => (path.endsWith(".d.ts") ? undefined : EXT[path.slice(path.lastIndexOf(".") + 1)]);

export class Trees {
  #parser?: Promise<Parser>;
  #langs = new Map<Grammar, Promise<Language>>();
  #load: Loader;
  constructor(load: Loader) {
    this.#load = load;
  }

  async parse(text: string, grammar: Grammar): Promise<N | undefined> {
    this.#parser ??= this.#load("web-tree-sitter.wasm").then(async (wasmBinary) => {
      await Parser.init({ wasmBinary });
      return new Parser();
    });
    const parser = await this.#parser;
    let lang = this.#langs.get(grammar);
    if (!lang) this.#langs.set(grammar, (lang = this.#load(`tree-sitter-${grammar}.wasm`).then((b) => Language.load(b))));
    parser.setLanguage(await lang);
    const tree = parser.parse(text);
    if (!tree) return undefined;
    const cursor = tree.walk();
    const copy = (p?: N): N => {
      const from = cursor.startPosition;
      const to = cursor.endPosition;
      const n: N = { t: cursor.nodeType, s: cursor.startIndex, e: cursor.endIndex, l: from.row + 1, el: to.row + 1, named: cursor.nodeIsNamed, c: [], f: Object.create(null), p };
      if (cursor.gotoFirstChild()) {
        do {
          const field = cursor.currentFieldName;
          const child = copy(n);
          n.c.push(child);
          if (field && !(field in n.f)) n.f[field] = child;
        } while (cursor.gotoNextSibling());
        cursor.gotoParent();
      }
      return n;
    };
    const root = copy();
    cursor.delete();
    tree.delete();
    return root;
  }
}
