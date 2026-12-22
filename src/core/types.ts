/** Shared types. No DOM, no Node API anywhere under src/core. */

export type Lang = "fr" | "en";
export interface Bi {
  fr: string;
  en: string;
}

export type Kind =
  | "llm" // call to a language model
  | "embedding"
  | "vector-store"
  | "local-model" // inference on the machine that runs the code
  | "ml" // classic learned model (scikit-learn, Keras…)
  | "face" // face or voice biometrics
  | "emotion"
  | "endpoint" // raw HTTP call to a model provider
  | "tool" // function handed to an agent
  | "data" // personal attribute read near what goes into a call
  | "decision" // output compared, sorted or tested
  | "log" // input or output written to a log
  | "import" // AI library imported, no call recognised in the file
  | "dependency"; // named in a manifest, no call seen

/** Kinds that are a use of AI by themselves. The others only describe one. */
export const USE_KINDS: readonly Kind[] = ["llm", "embedding", "local-model", "ml", "face", "emotion", "endpoint"];

export type Confidence = "high" | "medium" | "low";

export interface Finding {
  /** Identifier of the detector that produced it. */
  rule: string;
  kind: Kind;
  file: string;
  /** 1-based, inclusive. */
  line: number;
  endLine: number;
  excerpt: string;
  confidence: Confidence;
  reason: Bi;
  vendor?: string;
  model?: string;
  /** For a use of AI: line of what is sent, and line where the client is created. */
  inputLine?: number;
  clientLine?: number;
  /** For `data`, `decision`, `log` and `tool`: line of the AI call it belongs to. */
  of?: number;
  /** For `data`: identifiers of the word families, see detect/words.ts. */
  topic?: string;
}

export interface SourceFile {
  path: string;
  text: string;
}

export interface Scan {
  findings: Finding[];
  filesRead: number;
  /** Files that could not be parsed or were too large, with the reason. */
  skipped: { path: string; why: "size" | "syntax" }[];
}

export type Role = "provider" | "deployer" | "both";
