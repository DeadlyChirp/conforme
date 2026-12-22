import { readFile } from "node:fs/promises";
import { Trees } from "../core/detect/tree.ts";

/** Grammars read from the disk. The page reads the same files over HTTP. */
export const diskTrees = (): Trees => new Trees(async (file) => new Uint8Array(await readFile(new URL(`../../public/grammars/${file}`, import.meta.url))));
