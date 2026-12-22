import { isReadable, MAX_BYTES, scanFile, usesOf } from "../core/detect/scan.ts";
import { Trees } from "../core/detect/tree.ts";
import { TOPICS } from "../core/detect/words.ts";
import { draft, day, type Source, toInventory, toMarkdown } from "../core/dossier/dossier.ts";
import { PURPOSES } from "../core/law/purposes.ts";
import type { Finding, Role, SourceFile } from "../core/types.ts";
import { el, lang, say, t } from "./dom.ts";
import { contents, list, MAX_FILES, order, ReadError } from "./github.ts";
import { render } from "./markdown.ts";

interface Example extends Source {
  id: string;
  readOn: string;
  licence: string;
  purpose: string;
  findings: Finding[];
}

const trees = new Trees(async (file) => {
  const r = await fetch(`/grammars/${file}`);
  if (!r.ok) throw new Error(`${file}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
});

export async function startRepo(root: HTMLElement): Promise<void> {
  let source: Source | undefined;
  let findings: Finding[] = [];
  /** True while the use shown is the one we chose for a stored example. */
  let ours = false;
  let running: AbortController | undefined;

  const address = el("input", { type: "text", id: "address", placeholder: "https://github.com/", autocomplete: "off", spellcheck: "false", autocapitalize: "off", "aria-describedby": "state" });
  const read = el("button", { class: "go", type: "submit" }, t.read);
  const folder = el("input", { type: "file", class: "hidden", webkitdirectory: true, multiple: true });
  const form = el("form", { class: "bar", novalidate: true }, el("p", { class: "field wide" }, el("label", { for: "address" }, t.address), address), read, el("label", { class: "plain" }, folder, t.folder));
  const examples = el("ul", {});
  const state = el("p", { id: "state", role: "status" });
  const bar = el("i", {});
  const meter = el("div", { class: "meter", hidden: true }, bar);
  const purposes = el("select", { id: "purpose" }, el("option", { value: "" }, say(t.choose)), ...PURPOSES.map((p) => el("option", { value: p.id }, say(p.label[lang]))));
  const roles = el("select", { id: "role" }, ...(["both", "provider", "deployer"] as Role[]).map((r) => el("option", { value: r }, say(t.roles[r]))));
  const chosen = el("p", { class: "note", id: "chosen" });
  const cues = el("p", { class: "note" });
  const copy = el("button", { class: "plain", type: "button" }, t.copy);
  const save = el("button", { class: "plain", type: "button" }, t.save);
  const print = el("button", { class: "plain", type: "button", onclick: () => window.print() }, t.print);
  const actions = el("div", { class: "actions", hidden: true }, copy, save, print);
  const page = el("article", { id: "draft", class: "blank", "aria-label": t.draft }, el("p", {}, say(t.empty)));
  const choices = el("div", { class: "choices", hidden: true }, el("p", { class: "field" }, el("label", { for: "purpose" }, say(t.purpose)), purposes), el("p", { class: "field" }, el("label", { for: "role" }, t.role), roles));
  root.replaceChildren(form, el("div", { class: "examples" }, el("p", {}, say(t.examples)), examples), el("div", { class: "work" }, el("div", { class: "side" }, state, meter, choices, chosen, cues, actions), page));

  addEventListener("beforeprint", () => page.querySelectorAll("details").forEach((d) => (d.open = true)));
  const markdown = (): string => purposes.value ? toMarkdown(draft({ ...source!, ours }, findings, purposes.value, roles.value as Role, new Date()), lang) : toInventory(source!, findings, lang);
  const show = (): void => {
    if (!source) return;
    page.classList.remove("blank");
    page.replaceChildren(...render(markdown()));
    choices.hidden = false;
    actions.hidden = !purposes.value;
    choices.classList.toggle("todo", !purposes.value);
    chosen.textContent = ours ? say(t.ours) : purposes.value ? "" : say(t.undeclared);
    const topics = TOPICS.filter((x) => findings.some((f) => f.topic === x.id));
    cues.textContent = topics.length ? say(t.cues(topics.map((x) => x.label[lang]).join(", "))) : "";
  };
  const say2 = (text: string, bad = false): void => {
    state.textContent = say(text);
    state.classList.toggle("bad", bad);
  };
  const progress = (done: number, all: number): void => {
    meter.hidden = done >= all;
    bar.style.transform = `scaleX(${all ? done / all : 0})`;
    if (done < all) say2(t.progress(done, all));
  };
  const finish = (s: Source, f: Finding[], use = ""): void => {
    source = s;
    // What a code is for is never guessed: a new reading starts with nothing declared
    purposes.value = use;
    ours = use !== "";
    findings = f;
    const uses = usesOf(f).length;
    say2(`${t.done(s.filesRead, uses)}${s.filesTotal && s.filesTotal > s.filesRead ? ` ${t.capped(s.filesRead, s.filesTotal)}` : ""}`);
    show();
  };

  /** One reading at a time. Files are read one after the other so that the page stays usable. */
  async function start(files: (signal: AbortSignal) => Promise<{ source: Omit<Source, "filesRead">; count: number; files: AsyncIterable<SourceFile> }>): Promise<void> {
    running?.abort();
    const mine = (running = new AbortController());
    read.textContent = t.stop;
    for (const b of examples.querySelectorAll("button")) b.setAttribute("aria-pressed", "false");
    try {
      const job = await files(mine.signal);
      const found: Finding[] = [];
      let done = 0;
      let good = 0;
      progress(0, job.count);
      for await (const file of job.files) {
        mine.signal.throwIfAborted();
        const got = await scanFile(trees, file);
        if (typeof got !== "string") {
          found.push(...got);
          good++;
        }
        progress(++done, job.count);
        if (done % 8 === 0) await new Promise((r) => setTimeout(r));
      }
      mine.signal.throwIfAborted();
      if (running === mine) finish({ ...job.source, filesRead: good }, found);
    } catch (e) {
      if (running !== mine) return;
      meter.hidden = true;
      if ((e as Error).name === "AbortError") say2("");
      else say2(e instanceof ReadError ? t.errors[e.code] : t.errors.engine, true);
      if (e instanceof ReadError && e.code === "address") return address.focus();
      if ((e as Error).name === "AbortError") return;
      // The page never shows the draft of another repository under an error
      source = undefined;
      actions.hidden = choices.hidden = true;
      cues.textContent = chosen.textContent = "";
      page.classList.add("blank");
      page.replaceChildren(el("p", {}, say(t.empty)));
    } finally {
      if (running === mine) {
        running = undefined;
        read.textContent = t.read;
      }
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (running) return running.abort(new DOMException("", "AbortError"));
    void start(async (signal) => {
      say2(t.listing);
      const l = await list(address.value, signal);
      return { source: { name: l.name, commit: l.commit, base: `https://github.com/${l.name}/blob/${l.commit}/`, filesTotal: l.total }, count: l.paths.length, files: contents(l, signal) };
    });
  });
  folder.addEventListener("change", () => {
    const all = [...(folder.files ?? [])];
    if (!all.length) return;
    void start(async () => {
      const inside = (f: File): string => f.webkitRelativePath.split("/").slice(1).join("/") || f.name;
      const byPath = new Map(all.filter((f) => isReadable(inside(f)) && f.size <= MAX_BYTES).map((f) => [inside(f), f]));
      const paths = order([...byPath.keys()]);
      if (!paths.length) throw new ReadError("empty");
      const kept = paths.slice(0, MAX_FILES * 5);
      const files = (async function* (): AsyncGenerator<SourceFile> {
        for (const path of kept) yield { path, text: await byPath.get(path)!.text() };
      })();
      return { source: { name: all[0].webkitRelativePath.split("/")[0] || all[0].name, filesTotal: paths.length }, count: kept.length, files };
    }).then(() => (folder.value = ""));
  });
  purposes.addEventListener("change", () => {
    ours = false;
    show();
  });
  roles.addEventListener("change", show);
  copy.addEventListener("click", () => {
    void navigator.clipboard.writeText(markdown()).then(() => {
      copy.textContent = t.copied;
      setTimeout(() => (copy.textContent = t.copy), 1600);
    });
  });
  save.addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([markdown()], { type: "text/markdown" }));
    el("a", { href: url, download: `conforme-${source!.name.replace(/[^\w.-]+/g, "-")}.md` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });

  const index = (await fetch("/examples/index.json").then((r) => (r.ok ? r.json() : []), () => [])) as Omit<Example, "findings">[];
  for (const x of index) {
    const b = el("button", { type: "button", "aria-pressed": "false" }, x.name);
    b.addEventListener("click", async () => {
      running?.abort(new DOMException("", "AbortError"));
      const full = (await fetch(`/examples/${x.id}.json`).then((r) => r.json())) as Example;
      for (const o of examples.querySelectorAll("button")) o.setAttribute("aria-pressed", String(o === b));
      finish(full, full.findings, x.purpose);
    });
    examples.append(el("li", {}, b, " ", el("small", {}, `${say(t.exampleDate(day(x.readOn, lang)))}, ${x.licence}, ${x.review ? say(t.reviewed) : say(t.raw)}`)));
  }
}
