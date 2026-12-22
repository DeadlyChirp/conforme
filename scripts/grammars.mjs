// Copies the tree-sitter runtime and the four grammars from node_modules to public/grammars, with their SHA-256.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const files = {
  "web-tree-sitter.wasm": "web-tree-sitter/web-tree-sitter.wasm",
  "tree-sitter-python.wasm": "tree-sitter-python/tree-sitter-python.wasm",
  "tree-sitter-javascript.wasm": "tree-sitter-javascript/tree-sitter-javascript.wasm",
  "tree-sitter-typescript.wasm": "tree-sitter-typescript/tree-sitter-typescript.wasm",
  "tree-sitter-tsx.wasm": "tree-sitter-typescript/tree-sitter-tsx.wasm",
};
mkdirSync(`${root}public/grammars`, { recursive: true });
const sums = {};
for (const [name, from] of Object.entries(files)) {
  copyFileSync(`${root}node_modules/${from}`, `${root}public/grammars/${name}`);
  sums[name] = createHash("sha256").update(readFileSync(`${root}public/grammars/${name}`)).digest("hex");
}
writeFileSync(`${root}public/grammars/sha256.json`, JSON.stringify(sums, null, 2) + "\n");
console.log(sums);
