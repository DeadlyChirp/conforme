import type { Lang } from "../core/types.ts";
import { typo } from "../core/dossier/dossier.ts";
import { TEXT } from "./text.ts";

export const lang: Lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "fr";
export const t = TEXT[lang];
/** Text for the page, with French spacing. */
export const say = (s: string): string => typo(s, lang);

type Props = Record<string, string | number | boolean | ((e: never) => void) | undefined>;
/** Every text goes through a text node: nothing read from a repository is ever parsed as HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Node | string | undefined | false)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (typeof v === "function") e.addEventListener(k.slice(2), v as EventListener);
    else if (k.startsWith("--")) e.style.setProperty(k, String(v));
    else if (k === "class") e.className = String(v);
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children) if (c !== undefined && c !== false) e.append(c);
  return e;
}
export const svg = <T extends SVGElement>(tag: string): T => document.createElementNS("http://www.w3.org/2000/svg", tag) as T;
export const $ = <T extends Element = HTMLElement>(s: string): T => document.querySelector<T>(s)!;
