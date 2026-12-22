import type { Bi, Confidence, Finding, Kind, SourceFile } from "../types.ts";
import { DETECTORS, SHAPES, type Detector } from "./detectors.ts";
import type { N } from "./tree.ts";
import { VENDORS, vendorOfHost } from "./vendors.ts";
import { topicsIn } from "./words.ts";

/**
 * Reads one file. Python, JavaScript and TypeScript trees go through the same code: names are bound to what they hold,
 * then each call is followed back to the module it comes from. A comment or a loose string is never a call, so it never counts.
 */
type Binding = { k: "mod"; path: string } | { k: "expr"; n: N; sub?: string } | { k: "param"; type?: N; value?: N } | { k: "func"; n: N };
interface Scope {
  up?: Scope;
  names: Map<string, Binding[]>;
}
interface Ref {
  p: string;
  /** The `new Client(...)` at the root of the chain, to read its options. */
  ctor?: N;
}

const FUNCS = new Set(["function_definition", "lambda", "function_declaration", "function_expression", "arrow_function", "method_definition", "generator_function_declaration", "generator_function"]);
const CALLS = new Set(["call", "call_expression", "new_expression"]);
const WRAPS = new Set(["await", "await_expression", "parenthesized_expression", "as_expression", "satisfies_expression", "non_null_expression", "type_assertion", "as_pattern", "expression_statement"]);
const IDENTS = new Set(["identifier", "shorthand_property_identifier", "shorthand_property_identifier_pattern", "type_identifier"]);
const EITHER = new Set(["boolean_operator", "conditional_expression", "ternary_expression"]);
const OPTIONS = /^(model|model_name|modelName|model_id|modelId|temperature|top_p|topP|max_tokens|maxTokens|max_output_tokens|max_completion_tokens|seed|stream|response_format|timeout|api_key|apiKey|base_url|baseURL|tools|tool_choice|toolChoice|n|stop|user|metadata|headers|extra_headers|signal|device)$/;
/** Calls that give the output of a model loaded elsewhere in the file. They are not a second use. */
const RUNS = /^(transformers|@huggingface\/transformers|@xenova\/transformers)\.(.*\.)?(pipeline\(\)|from_pretrained\(\)(\.generate)?)$|^spacy\.load\(\)$|^(tensorflow|keras|tf_keras)\..*(load_model|model_from_json)\(\)\.predict$/;
/** In a chain `prompt | model | parser`, the part that calls someone. */
const LC_MODEL = /langchain[\w./-]*\.(Chat(?!Prompt|Message)|Azure|OpenAI|Ollama|init_|initChat)/;
const NOT_A_DECISION = /\b(len|finish_reason|stop_reason|finishReason|stopReason|status|status_code|usage|tool_calls|toolCalls|length|type|role|content_type|error)\b/;
const LOGGER = /^(self\.|this\.)?_?(logger|logging|log|journal|console|winston|pino)\.(info|debug|warning|warn|error|exception|log|trace|critical)$|^print$/;
const HTTP = /(^|\.)(fetch|post|request|get|urlopen|Request|axios|got|ky|stream|create)$/;

const clip = (s: string, n = 180): string => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** « langchain_openai », « langchain.llms » and « @langchain/openai » belong to the same family. */
const family = (m: string): string => m.replace(/^@/, "").split(/[._/-]/)[0];
/** Too general to say « AI » by their name alone: boto3 talks to all of AWS, « ai » and « agents » are common folder names. */
const GENERAL = new Set(["boto3", "ai", "agents"]);
const AI_MODULES = [...new Set(DETECTORS.flatMap((d) => d.modules))].filter((m) => !GENERAL.has(m)).sort((a, b) => b.length - a.length);

export function analyse(file: SourceFile, root: N): Finding[] {
  const src = file.text;
  const lines = src.split(/\r?\n/);
  const top: Scope = { names: new Map() };
  const scopes = new Map<N, Scope>();
  const members = new Map<string, Binding[]>();
  const out: Finding[] = [];
  const calls: N[] = [];
  const text = (n: N): string => src.slice(n.s, n.e);
  const inner = (n: N): N | undefined => n.c.find((c) => c.named && c.t !== "comment");

  const scopeOf = (n: N): Scope => {
    for (let p: N | undefined = n; p; p = p.p) {
      const s = scopes.get(p);
      if (s) return s;
    }
    return top;
  };
  const add = (map: Map<string, Binding[]>, name: string, b: Binding): void => {
    const list = map.get(name);
    if (list) list.push(b);
    else map.set(name, [b]);
  };
  const lookup = (name: string, scope: Scope | undefined): Binding[] => {
    for (let s = scope; s; s = s.up) {
      const b = s.names.get(name);
      if (b) return b;
    }
    return [];
  };
  const selfProp = (n: N): string | undefined => {
    const o = n.f.object;
    return (n.t === "attribute" || n.t === "member_expression") && o && /^(self|cls|this)$/.test(text(o)) ? text(n.f.attribute ?? n.f.property) : undefined;
  };

  /** A file of the same project is not a library: the name stays unknown, and only the shape of the call can speak. */
  const own = (mod: string): string => (/^(\.|@\/|~\/|#)/.test(mod) ? "?" : mod);

  /* Pass 1: what each name holds. */
  const bind = (target: N, value: Binding, scope: Scope): void => {
    if (IDENTS.has(target.t)) return add(scope.names, text(target), value);
    const prop = selfProp(target);
    if (prop) return add(members, prop, value);
    if (target.t === "subscript" || target.t === "subscript_expression") return bind(target.f.value ?? target.f.object, value, scope);
    if (target.t === "object_pattern")
      for (const c of target.c) {
        const key = c.t === "pair_pattern" ? c.f.key : c.t === "object_assignment_pattern" ? c.f.left : c;
        const to = c.t === "pair_pattern" ? c.f.value : key;
        if (!c.named || !key) continue;
        if (value.k === "expr") bind(to, { ...value, sub: text(key) }, scope);
        else if (value.k === "mod") bind(to, { k: "mod", path: `${value.path}.${text(key)}` }, scope);
        else bind(to, value, scope);
      }
    else if (/pattern|tuple|list/.test(target.t)) for (const c of target.c) if (c.named) bind(c, value, scope);
  };
  const strOf = (n: N): string => text(n).replace(/^[a-zA-Z]*(['"`]{3}|['"`])/, "").replace(/(['"`]{3}|['"`])$/, "");
  const params = (list: N | undefined, scope: Scope): void => {
    for (const c of list?.c ?? []) {
      if (!c.named) continue;
      if (c.t === "identifier") add(scope.names, text(c), { k: "param" });
      else {
        const name = c.f.name ?? c.f.pattern ?? c.f.left ?? inner(c);
        const b: Binding = { k: "param", type: c.f.type, value: c.f.value ?? c.f.right };
        if (!name) continue;
        bind(name, b, scope);
        if (c.c.some((x) => x.t === "accessibility_modifier")) add(members, text(name), b);
      }
    }
  };
  const imported: { mod: string; n: N }[] = [];
  const walk = (n: N, scope: Scope): void => {
    let s = scope;
    if (FUNCS.has(n.t)) {
      if (n.f.name && n.t !== "method_definition") add(scope.names, text(n.f.name), { k: "func", n });
      if (n.f.name) add(members, text(n.f.name), { k: "func", n });
      s = { up: scope, names: new Map() };
      scopes.set(n, s);
      if (n.f.parameters) params(n.f.parameters, s);
      if (n.f.parameter) add(s.names, text(n.f.parameter), { k: "param" });
    }
    const f = n.f;
    if (n.t === "import_statement" && f.source) {
      // import OpenAI, { x as y } from "z"
      const mod = own(strOf(f.source));
      if (!n.c.some((c) => c.t === "type")) imported.push({ mod, n });
      if (!n.c.some((c) => c.t === "type"))
        for (const clause of n.c.filter((c) => c.t === "import_clause"))
          for (const c of clause.c) {
            if (c.t === "identifier") add(scope.names, text(c), { k: "mod", path: `${mod}.default` });
            if (c.t === "namespace_import") add(scope.names, text(inner(c)!), { k: "mod", path: mod });
            if (c.t === "named_imports") for (const i of c.c) if (i.t === "import_specifier") add(scope.names, text(i.f.alias ?? i.f.name), { k: "mod", path: `${mod}.${text(i.f.name)}` });
          }
      return;
    }
    if (n.t === "import_statement") {
      for (const c of n.c) {
        if (c.t === "dotted_name" || c.t === "aliased_import") imported.push({ mod: text(c.f.name ?? c), n });
        if (c.t === "dotted_name") add(scope.names, text(c).split(".")[0], { k: "mod", path: text(c).split(".")[0] });
        if (c.t === "aliased_import") add(scope.names, text(c.f.alias), { k: "mod", path: text(c.f.name) });
      }
      return;
    }
    if (n.t === "import_from_statement") {
      const mod = own(text(f.module_name));
      imported.push({ mod, n });
      for (const c of n.c) {
        if (c === f.module_name) continue;
        if (c.t === "dotted_name") add(scope.names, text(c), { k: "mod", path: `${mod}.${text(c)}` });
        if (c.t === "aliased_import") add(scope.names, text(c.f.alias), { k: "mod", path: `${mod}.${text(c.f.name)}` });
      }
      return;
    }
    if ((n.t === "assignment" || n.t === "assignment_expression" || n.t === "augmented_assignment" || n.t === "augmented_assignment_expression") && f.left && f.right) bind(f.left, { k: "expr", n: f.right }, s);
    if (n.t === "variable_declarator" && f.value) bind(f.name, FUNCS.has(f.value.t) ? { k: "func", n: f.value } : { k: "expr", n: f.value }, s);
    if (n.t === "named_expression") bind(f.name, { k: "expr", n: f.value }, s);
    if ((n.t === "for_statement" || n.t === "for_in_clause" || n.t === "for_in_statement") && f.left && f.right) bind(f.left, { k: "expr", n: f.right }, s);
    if (n.t === "as_pattern" && f.alias) for (const c of f.alias.c.length ? f.alias.c : [f.alias]) bind(c, { k: "expr", n: inner(n)! }, s);
    if (/field_definition$/.test(n.t) && (f.name ?? f.property)) add(members, text(f.name ?? f.property), f.value ? ({ k: FUNCS.has(f.value.t) ? "func" : "expr", n: f.value } as Binding) : { k: "param", type: f.type });
    if (CALLS.has(n.t)) {
      calls.push(n);
      const fn = f.function;
      const prop = fn && (fn.f.attribute ?? fn.f.property);
      // results.append(x), results.push(x): the list now holds x
      if (prop && /^(append|push|add|extend|unshift|set|insert)$/.test(text(prop))) for (const a of f.arguments?.c ?? []) if (a.named && IDENTS.has(fn.f.object.t)) add(s.names, text(fn.f.object), { k: "expr", n: a });
    }
    for (const c of n.c) walk(c, s);
    // list.filter((x) => …): x is an element of list
    if (n.t === "call_expression" && f.function?.f.property && /^(filter|map|sort|toSorted|find|some|every|forEach|flatMap|reduce)$/.test(text(f.function.f.property)))
      for (const a of f.arguments?.c ?? []) {
        const own = a.t === "arrow_function" ? scopes.get(a) : undefined;
        if (own) for (const b of own.names.values()) for (let i = 0; i < b.length; i++) if (b[i].k === "param") b[i] = { k: "expr", n: f.function.f.object };
      }
  };
  walk(root, top);

  /* Pass 2: where a chain comes from. */
  const returns = (fn: N): N[] => {
    const body = fn.f.body;
    if (!body) return [];
    if (!/block|suite/.test(body.t)) return [body];
    const list: N[] = [];
    const go = (n: N): void => {
      if (n.t === "return_statement" || n.t === "yield") {
        const v = inner(n);
        if (v) list.push(v);
      } else if (!FUNCS.has(n.t)) n.c.forEach(go);
    };
    go(body);
    return list;
  };
  const args = (call: N): N[] => (call.f.arguments?.c ?? []).filter((c) => c.named && c.t !== "comment");
  /** Named options: keyword arguments in Python, first object in JavaScript. */
  const options = (call: N): Map<string, N> => {
    const map = new Map<string, N>();
    for (const a of args(call)) {
      if (a.t === "keyword_argument") map.set(text(a.f.name), a.f.value);
      if (a.t === "object") for (const p of a.c) {
        if (p.t === "pair") map.set(text(p.f.key).replace(/^['"]|['"]$/g, ""), p.f.value);
        if (p.t === "shorthand_property_identifier") map.set(text(p), p);
      }
    }
    return map;
  };
  const fromBinding = (b: Binding, scope: Scope, d: number): Ref | undefined => {
    if (b.k === "mod") return { p: b.path };
    if (b.k === "expr") {
      const r = ref(b.n, d + 1);
      return r && b.sub ? { ...r, p: `${r.p}.${b.sub}` } : r;
    }
    if (b.k === "param") {
      if (b.type) {
        const name = text(b.type).replace(/^:\s*/, "").match(/[A-Za-z_][\w.]*/)?.[0] ?? "";
        const [head, ...rest] = name.split(".");
        const t = lookup(head, scope).find((x) => x.k === "mod");
        if (t?.k === "mod") return { p: `${[t.path, ...rest].join(".")}()` };
      }
      return b.value ? ref(b.value, d + 1) : undefined;
    }
    return undefined;
  };
  const known = (r?: Ref): r is Ref => !!r && !r.p.startsWith("?");
  /** Each node is resolved once. While it is being resolved it counts as unknown, which also cuts the loops of `x = f(x)`. */
  const refs = new Map<N, Ref | undefined>();
  const ref = (n: N, d = 0): Ref | undefined => {
    if (refs.has(n)) return refs.get(n);
    if (d > 300) return undefined;
    refs.set(n, undefined);
    const r = resolve(n, d);
    refs.set(n, r);
    return r;
  };
  const resolve = (n: N, d: number): Ref | undefined => {
    if (IDENTS.has(n.t)) {
      const scope = scopeOf(n);
      const bs = lookup(text(n), scope);
      for (const b of bs) {
        const r = fromBinding(b, scope, d);
        if (known(r)) return r;
      }
      return { p: `?.${text(n)}` };
    }
    const prop = selfProp(n);
    if (prop) {
      for (const b of members.get(prop) ?? []) {
        const r = fromBinding(b, scopeOf(n), d);
        if (known(r)) return r;
      }
      return { p: `?.${prop}` };
    }
    if (n.t === "attribute" || n.t === "member_expression") {
      const o = ref(n.f.object, d + 1);
      return o && { ...o, p: `${o.p}.${text(n.f.attribute ?? n.f.property)}` };
    }
    if (n.t === "subscript" || n.t === "subscript_expression") {
      const o = ref(n.f.value ?? n.f.object, d + 1);
      return o && { ...o, p: `${o.p}[]` };
    }
    if (CALLS.has(n.t)) {
      const fn = n.f.function ?? n.f.constructor;
      if (!fn || typeof fn !== "object") return undefined;
      const first = args(n)[0];
      if (fn.t === "import" || (text(fn) === "require" && !lookup("require", scopeOf(fn)).length) || text(fn) === "__import__") return first && { p: str(first) ?? "?" };
      const r = ref(fn, d + 1);
      if (text(fn) === "getattr" && args(n)[1]) {
        const o = ref(first, d + 1);
        const name = str(args(n)[1]);
        return o && name ? { ...o, p: `${o.p}.${name}` } : undefined;
      }
      if (r?.p === "importlib.import_module") return first && { p: str(first) ?? "?" };
      if (IDENTS.has(fn.t) || selfProp(fn)) {
        const bs = selfProp(fn) ? (members.get(selfProp(fn)!) ?? []) : lookup(text(fn), scopeOf(fn));
        for (const b of bs) if (b.k === "func") for (const v of returns(b.n)) {
          const got = ref(v, d + 1);
          if (known(got)) return got;
        }
      }
      // prompt.pipe(model)
      if (/\.pipe$/.test(text(fn)) && first) {
        const piped = ref(first, d + 1);
        if (known(piped) && LC_MODEL.test(piped.p)) return piped;
      }
      const named = r && /(^|\.)client$/.test(r.p) && first ? (str(first) ?? "") : "";
      return r && { p: `${r.p}(${named})`, ctor: r.ctor ?? n };
    }
    if (WRAPS.has(n.t)) return inner(n) && ref(inner(n)!, d + 1);
    if (EITHER.has(n.t) || n.t === "binary_expression" || n.t === "binary_operator") {
      const pipe = n.t === "binary_operator";
      for (const c of n.c) if (c.named) {
        const r = ref(c, d + 1);
        if (known(r) && (!pipe || LC_MODEL.test(r.p))) return r;
      }
    }
    return undefined;
  };

  /** Constant text, followed through names. Unknown parts become `{}`. */
  const strings = new Map<N, string | undefined>();
  const str = (n: N, d = 0): string | undefined => {
    if (strings.has(n)) return strings.get(n);
    if (d > 60) return undefined;
    strings.set(n, undefined);
    const s = constant(n, d);
    strings.set(n, s);
    return s;
  };
  const constant = (n: N, d: number): string | undefined => {
    if (n.t === "string" || n.t === "template_string") {
      let s = "";
      const parts = n.c.filter((c) => /interpolation|template_substitution/.test(c.t));
      if (!parts.length) return strOf(n);
      let at = n.s;
      for (const p of parts) {
        const v = inner(p);
        s += src.slice(at, p.s) + ((v && str(v, d + 1)) ?? "{}");
        at = p.e;
      }
      s += src.slice(at, n.e);
      return s.replace(/^[a-zA-Z]*(['"`]{3}|['"`])/, "").replace(/(['"`]{3}|['"`])$/, "");
    }
    if (n.t === "concatenated_string") return n.c.filter((c) => c.named).map((c) => str(c, d + 1) ?? "{}").join("");
    if (IDENTS.has(n.t) || selfProp(n)) {
      for (const b of selfProp(n) ? (members.get(selfProp(n)!) ?? []) : lookup(text(n), scopeOf(n))) {
        const v = b.k === "expr" && !b.sub ? b.n : b.k === "param" ? b.value : undefined;
        const s = v && str(v, d + 1);
        if (s !== undefined) return s;
      }
      return undefined;
    }
    if (/^binary_/.test(n.t) || EITHER.has(n.t)) {
      const parts = n.c.filter((c) => c.named).map((c) => str(c, d + 1));
      if (n.c.some((c) => c.t === "+")) return parts.some(Boolean) ? parts.map((p) => p ?? "{}").join("") : undefined;
      return parts.find((p) => p !== undefined);
    }
    if (CALLS.has(n.t)) {
      const fn = text(n.f.function ?? n);
      const a = args(n);
      if (/^(os\.getenv|os\.environ\.get|getenv)$/.test(fn) && a[1]) return str(a[1], d + 1);
      if (/\.format$/.test(fn) && n.f.function?.f.object) return str(n.f.function.f.object, d + 1);
    }
    if (WRAPS.has(n.t)) return inner(n) && str(inner(n)!, d + 1);
    return undefined;
  };

  /* Pass 3: the uses. */
  const push = (n: N, f: { rule: string; kind: Kind; confidence: Confidence; reason: Bi } & Partial<Finding>, end = n): void => {
    if (out.some((o) => o.rule === f.rule && o.line === n.l && o.topic === f.topic)) return;
    out.push({ file: file.path, line: n.l, endLine: end.el, excerpt: clip((lines[n.l - 1] ?? "").trim()), ...f });
  };
  const uses = new Map<N, number>();
  /** Line of what is sent, and line where the client is created: the evidence for « data goes in » and « a vendor receives it ». */
  const places = (call: N, r?: Ref): Pick<Finding, "inputLine" | "clientLine"> => {
    const o = options(call);
    const named = ["messages", "input", "contents", "prompt", "inputs", "content", "texts", "documents"].map((k) => o.get(k)).find(Boolean);
    const first = named ?? args(call).find((a) => a.t !== "keyword_argument" && a.t !== "object");
    return { inputLine: first?.l ?? call.l, clientLine: r?.ctor?.l ?? call.l };
  };
  /** Families of libraries for which a call was recognised in this file. */
  const resolved = new Set<string>();
  const match = (p: string): { det: Detector; rest: string } | undefined => {
    for (const det of DETECTORS)
      for (const m of det.modules) {
        if (!p.startsWith(m) || !/^[./]/.test(p.slice(m.length))) continue;
        const rest = p.slice(m.length + 1);
        if (det.call.test(rest)) {
          resolved.add(family(m));
          return { det, rest };
        }
      }
    return undefined;
  };
  const modelOf = (call: N, r?: Ref): string | undefined => {
    const o = options(call);
    const c = r?.ctor && r.ctor !== call ? options(r.ctor) : undefined;
    const pos = r?.ctor && /GenerativeModel|LLM$|SentenceTransformer/.test(r.p) ? args(r.ctor)[0] : /from_pretrained$/.test(r?.p ?? "") ? args(call)[0] : undefined;
    const node = o.get("model") ?? o.get("modelId") ?? o.get("model_id") ?? c?.get("model") ?? c?.get("model_name") ?? c?.get("modelName") ?? pos;
    if (!node) return undefined;
    // openai("gpt-…") in the AI SDK
    return str(node) ?? (CALLS.has(node.t) && args(node)[0] ? str(args(node)[0]) : undefined);
  };
  for (const call of calls) {
    const fn = call.f.function ?? call.f.constructor;
    if (!fn || !fn.t) continue;
    const r = ref(fn);
    if (!r) continue;
    const hit = match(r.p);
    if (hit) {
      const { det } = hit;
      const base = r.ctor && (options(r.ctor).get("base_url") ?? options(r.ctor).get("baseURL") ?? options(r.ctor).get("openai_api_base"));
      const url = base && str(base);
      let vendor = det.vendor;
      if (/Azure/.test(r.p)) vendor = "azure";
      if (det.id === "ai-sdk") {
        const m = options(call).get("model");
        const provider = m && CALLS.has(m.t) ? ref(m.f.function)?.p.match(/^@ai-sdk\/([\w-]+)/)?.[1] : undefined;
        if (provider) vendor = provider === "google-vertex" ? "google" : provider === "amazon-bedrock" ? "bedrock" : provider in VENDORS ? provider : "router";
      }
      if (url) vendor = vendorOfHost(url) ?? "router";
      let kind = det.kind;
      if (det.id === "deepface-analyze") {
        const a = options(call).get("actions");
        if (a && !/emotion/.test(text(a))) kind = "face";
      }
      push(call, { rule: det.id, kind, vendor, confidence: det.confidence ?? "high", model: modelOf(call, r), ...places(call, r), reason: { fr: `${det.what.fr} (${r.p})`, en: `${det.what.en} (${r.p})` } });
      if (kind !== "vector-store") uses.set(call, call.l);
      continue;
    }
    if (RUNS.test(r.p)) {
      uses.set(call, r.ctor?.l ?? call.l);
      continue;
    }
    if (HTTP.test(r.p)) {
      const first = args(call)[0];
      const target = options(call).get("url") ?? first;
      const url = target && str(target);
      const vendor = url && vendorOfHost(url.replace(/^\{\}/, ""));
      if (vendor) {
        push(call, { rule: "http-endpoint", kind: "endpoint", vendor, confidence: "high", ...places(call), reason: { fr: `requête HTTP vers ${VENDORS[vendor].name}`, en: `HTTP request to ${VENDORS[vendor].name}` } });
        uses.set(call, call.l);
        continue;
      }
      // Address read from the settings, path of a well-known protocol
      if (url && /^\{\}.*\/(v1\/)?(chat\/completions|messages|responses|embeddings)$/.test(url)) {
        push(call, { rule: "http-endpoint-unknown-host", kind: "endpoint", vendor: "router", confidence: "medium", ...places(call), reason: { fr: "requête HTTP au format d'un modèle de langage, adresse fixée par la configuration", en: "HTTP request in the format of a language model, address set by the configuration" } });
        uses.set(call, call.l);
        continue;
      }
    }
    if (r.p.startsWith("?")) {
      const shape = SHAPES.find((s) => s.call.test(r.p) && (s.needs ?? []).every((k) => options(call).has(k)));
      if (shape) {
        push(call, { rule: shape.id, kind: shape.kind, vendor: shape.vendor, confidence: "medium", model: modelOf(call), ...places(call), reason: { fr: `${shape.what.fr}, reconnu à sa forme : le client vient d'un autre fichier`, en: `${shape.what.en}, recognised by its shape: the client comes from another file` } });
        uses.set(call, call.l);
      }
    }
  }

  /* Pass 4: what goes in. */
  const inputs = new Map<string, number>();
  for (const [call, of] of uses) {
    const seen = new Set<N>();
    const note = (n: N, s: string, confidence: Confidence, reason: Bi): void => {
      for (const { topic, word } of topicsIn(s.replace(/hugging[\s_-]?face|face[\s_-]?api/gi, " "))) {
        if (out.some((o) => o.kind === "data" && o.of === of && o.topic === topic.id)) continue;
        push(n, { rule: `data-${topic.id}`, kind: "data", topic: topic.id, of, confidence, reason: { fr: reason.fr.replace("%", word), en: reason.en.replace("%", word) } });
      }
    };
    const visit = (n: N, d: number): void => {
      if (d > 4 || seen.has(n)) return;
      seen.add(n);
      if (n.t === "comment") return;
      if ((n.t === "keyword_argument" && OPTIONS.test(text(n.f.name))) || (n.t === "pair" && OPTIONS.test(text(n.f.key).replace(/['"]/g, "")))) return;
      if (n.t === "keyword_argument" || n.t === "pair") return visit(n.f.value, d);
      if (/^(string|template_string|concatenated_string)$/.test(n.t)) note(n, text(n), "medium", { fr: "mot « % » dans le texte envoyé", en: "word “%” in the text sent" });
      if (CALLS.has(n.t)) {
        // the name of a function is not a piece of data, the object it reads is
        const receiver = n.f.function?.f.object;
        if (receiver) visit(receiver, d);
        n.f.arguments?.c.forEach((c) => visit(c, d));
        return;
      }
      if (IDENTS.has(n.t)) {
        if (lookup(text(n), scopeOf(n)).some((b) => b.k === "mod")) return;
        note(n, text(n), "medium", { fr: "variable dont le nom contient « % »", en: "variable whose name contains “%”" });
        inputs.set(text(n), of);
        for (const b of lookup(text(n), scopeOf(n))) if (b.k === "expr") visit(b.n, d + 1);
        return;
      }
      if (n.t === "property_identifier" || (n.p?.t === "attribute" && n.p.f.attribute === n)) note(n, text(n), "medium", { fr: "champ dont le nom contient « % »", en: "field whose name contains “%”" });
      if (FUNCS.has(n.t)) return;
      n.c.forEach((c) => visit(c, d));
    };
    call.f.arguments?.c.forEach((a) => visit(a, 0));
    for (let p = call.p; p; p = p.p)
      if (FUNCS.has(p.t) && p.f.name) {
        note(p.f.name, text(p.f.name), "low", { fr: "nom de la fonction qui contient l'appel : « % »", en: "name of the function around the call: “%”" });
        break;
      }
  }

  /* Pass 5: what comes out, and what is done with it. Gives the line of the call, or 0. */
  const from = (n: N, seen = new Set<N>()): number => {
    if (seen.has(n) || seen.size > 4000) return 0;
    seen.add(n);
    const of = uses.get(n);
    if (of) return of;
    const viaFunc = (fn: N): number => {
      for (const v of returns(fn)) {
        const l = from(v, seen);
        if (l) return l;
      }
      return 0;
    };
    if (IDENTS.has(n.t) || selfProp(n)) {
      for (const b of selfProp(n) ? (members.get(selfProp(n)!) ?? []) : lookup(text(n), scopeOf(n))) {
        const l = b.k === "expr" ? from(b.n, seen) : b.k === "func" ? viaFunc(b.n) : 0;
        if (l) return l;
      }
      return 0;
    }
    if (FUNCS.has(n.t)) return 0;
    for (const c of n.c) {
      const l = from(c, seen);
      if (l) return l;
    }
    return 0;
  };
  const decided = (n: N, of: number, confidence: Confidence, reason: Bi): void => push(n, { rule: "decision", kind: "decision", of, confidence, reason });
  if (uses.size || /tool/i.test(src)) {
    const go = (n: N): void => {
      if (n.t === "comparison_operator" || n.t === "binary_expression") {
        const op = n.c.find((c) => /^(<|>|<=|>=|==|===|in)$/.test(c.t))?.t;
        if (op && !NOT_A_DECISION.test(text(n)) && !/\b(None|null|undefined)\b/.test(text(n))) {
          const of = from(n);
          if (of) decided(n, of, /[<>]/.test(op) ? "high" : "medium", { fr: "la sortie du modèle est comparée à une valeur", en: "the output of the model is compared to a value" });
        }
      }
      if (CALLS.has(n.t) && n.f.function) {
        const fn = n.f.function;
        const name = text(fn.f.attribute ?? fn.f.property ?? fn);
        // max(0, x) keeps a number in a range, max(scores) and max(list, key=…) choose
        const clamps = /^(max|min)$/.test(name) && args(n).filter((a) => a.t !== "keyword_argument").length > 1;
        if (/^(sort|sorted|toSorted|argsort|argmax|nlargest|max|min|sort_values|orderBy|sortBy)$/.test(name) && !clamps && !uses.has(n)) {
          const of = (fn.f.object ? from(fn.f.object) : 0) || args(n).map((a) => from(a.t === "keyword_argument" ? a.f.value : a)).find(Boolean) || 0;
          if (of) decided(n, of, "high", { fr: "la sortie du modèle sert à classer", en: "the output of the model is used to rank" });
        }
        if (LOGGER.test(text(fn))) {
          const a = args(n);
          let of = a.map((x) => from(x)).find(Boolean) ?? 0;
          if (!of) {
            const look = (x: N): number => (IDENTS.has(x.t) && scopeOf(x) !== top ? (inputs.get(text(x)) ?? 0) : (x.c.map(look).find(Boolean) ?? 0));
            of = a.map(look).find(Boolean) ?? 0;
          }
          if (of) push(n, { rule: "log", kind: "log", of, confidence: "medium", reason: { fr: "une entrée ou une sortie du modèle est écrite dans un journal", en: "an input or an output of the model is written to a log" } });
        }
        const r = ref(fn);
        if (r && /^(ai\.tool|@langchain\/core.*\.tool|(langchain|langchain_core)[\w.]*\.(tool|StructuredTool\.from_function)|agents\.function_tool|@modelcontextprotocol\/sdk.*\.(tool|registerTool)|mcp\..*\.tool)$/.test(r.p)) tool(n);
      }
      if (n.t === "decorator") {
        const r = inner(n) && ref(CALLS.has(inner(n)!.t) ? inner(n)!.f.function : inner(n)!);
        if (r && /^(langchain|langchain_core|crewai|agents|smolagents|mcp|fastmcp|pydantic_ai)\b.*(tool|function_tool|tool_plain)$/.test(r.p) && !CALLS.has(inner(n)!.t)) tool(n);
      }
      n.c.forEach(go);
    };
    go(root);
    for (const [call, of] of uses) {
      const t = options(call).get("tools");
      if (t) push(t.p ?? t, { rule: "agent-tools", kind: "tool", of, confidence: "high", reason: { fr: "le modèle reçoit des outils qu'il peut appeler", en: "the model is given tools it can call" } });
    }
  }
  function tool(n: N): void {
    push(n, { rule: "agent-tool", kind: "tool", confidence: "high", reason: { fr: "fonction mise à la disposition d'un agent", en: "function handed to an agent" } });
  }
  // Safety net: a library of AI is imported and nothing of it was recognised. Said once per file and library, never silently dropped.
  for (const { mod, n } of imported) {
    const m = AI_MODULES.find((x) => mod === x || (mod.startsWith(x) && /^[./]/.test(mod.slice(x.length))));
    if (!m || resolved.has(family(m)) || out.some((o) => o.rule === `import-${family(m)}`) || /[./](types|errors|exceptions)\b/.test(mod) || file.path.split("/").includes(family(m))) continue;
    push(n, { rule: `import-${family(m)}`, kind: "import", confidence: "low", reason: { fr: `bibliothèque « ${mod} » importée, appel non trouvé`, en: `library “${mod}” imported, call not found` } });
  }
  return out.sort((a, b) => a.line - b.line);
}
