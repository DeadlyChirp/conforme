// Serves dist/ on port 5185 with the headers of public/_headers, so that the content security policy is tested too.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".woff2": "font/woff2", ".txt": "text/plain" };
const rules = [];
for (const line of (await readFile(join(root, "_headers"), "utf8")).split(/\r?\n/)) {
  if (/^\S/.test(line)) rules.push({ match: new RegExp(`^${line.trim().replaceAll("*", ".*")}$`), headers: [] });
  else if (line.trim()) rules.at(-1).headers.push([line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()]);
}
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = normalize(join(root, path.endsWith("/") ? `${path}index.html` : path));
  const body = file.startsWith(normalize(root)) ? await readFile(file).catch(() => undefined) : undefined;
  for (const r of rules) if (r.match.test(path)) for (const [k, v] of r.headers) res.setHeader(k, v);
  res.setHeader("Content-Type", TYPES[extname(file)] ?? "application/octet-stream");
  res.writeHead(body ? 200 : 404).end(body ?? "404");
}).listen(5185, () => console.log("http://localhost:5185"));
