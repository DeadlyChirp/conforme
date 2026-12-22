import { cite, since } from "../core/dossier/dossier.ts";
import { HERO_CODE } from "../core/hero.ts";
import { assess, type Assessment, byDate, type Item } from "../core/law/engine.ts";
import { purpose, WHEEL } from "../core/law/purposes.ts";
import { isGdpr, ref, said, title } from "../core/law/texts.ts";
import type { Finding } from "../core/types.ts";
import hero from "../data/hero.json" with { type: "json" };
import { $, el, lang, say, svg, t } from "./dom.ts";

/** Stored result of the scan of the twelve lines. A test checks that a fresh scan gives the same. */
const findings = hero as Finding[];
const today = new Date();
const STEP = 45;
const still = matchMedia("(prefers-reduced-motion: reduce)");

export function startHero(): void {
  const section = $("#hero");
  const stage = $("#stage");
  const threads = $<SVGSVGElement>("#threads");
  let at = 0;
  let current: Assessment = assess(findings, WHEEL[0], "both", today);

  /* Code */
  const code = $("#code");
  code.setAttribute("aria-label", say(t.codeLabel));
  const rows = HERO_CODE.trimEnd().split("\n").map((l) => el("span", { class: "row" }, l || " "));
  code.append(...rows);
  const pins = new Map<number, HTMLElement>();
  for (const line of [3, 6, 9, 12]) {
    const pin = el("i", { class: "pin" });
    pins.set(line, pin);
    $("#listing").append(pin);
  }

  /* Wheel */
  const labels = WHEEL.map((id, k) => {
    const input = el("input", { type: "radio", name: "use", value: id, onchange: () => turn(k) });
    return el("label", { "--k": k }, input, say(purpose(id).label[lang]));
  });
  const drum = el("div", { class: "drum", role: "radiogroup", "aria-labelledby": "sentence", "--turn": 0 }, el("div", { class: "slot" }), el("div", { class: "cylinder" }, ...labels));
  const arrow = (d: string): SVGSVGElement => {
    const s = svg<SVGSVGElement>("svg");
    s.setAttribute("viewBox", "0 0 16 16");
    s.setAttribute("aria-hidden", "true");
    const p = svg("path");
    p.setAttribute("d", d);
    s.append(p);
    return s;
  };
  const up = el("button", { type: "button", "aria-label": t.previous, onclick: () => turn(at - 1) }, arrow("M2 11l6-6 6 6"));
  const down = el("button", { type: "button", "aria-label": t.next, onclick: () => turn(at + 1) }, arrow("M2 5l6 6 6-6"));
  $("#wheel").append(drum, el("div", { class: "turners" }, up, down, el("p", {}, t.turn)));

  let from: { y: number; at: number; moved: boolean } | undefined;
  const clamp = (n: number): number => Math.max(0, Math.min(WHEEL.length - 1, n));
  drum.addEventListener("pointerdown", (e) => {
    from = { y: e.clientY, at, moved: false };
  });
  addEventListener("pointermove", (e) => {
    if (!from) return;
    const turnBy = (from.y - e.clientY) / STEP;
    if (Math.abs(turnBy) > 0.12) from.moved = true;
    if (!from.moved) return;
    drum.classList.add("drag");
    drum.style.setProperty("--turn", String(Math.max(-0.35, Math.min(WHEEL.length - 0.65, from.at + turnBy))));
    const near = clamp(Math.round(from.at + turnBy));
    if (near !== at) turn(near, true);
  });
  const release = (): void => {
    if (from?.moved) {
      drum.classList.remove("drag");
      drum.style.setProperty("--turn", String(at));
      // the click that follows a drag must not select the label under the finger
      addEventListener("click", (e) => { if (drum.contains(e.target as Node)) e.preventDefault(); }, { capture: true, once: true });
      setTimeout(() => (from = undefined));
    } else from = undefined;
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  let last = 0;
  let scrolled = -1000;
  addEventListener("scroll", () => (scrolled = performance.now()), { passive: true });
  drum.addEventListener("wheel", (e) => {
    const next = clamp(at + Math.sign(e.deltaY));
    if (next === at) return; // at the end of the wheel, the page scrolls again
    if (performance.now() - scrolled < 400) return; // a scroll that began on the page goes on, even when the wheel passes under the pointer
    e.preventDefault();
    if (e.timeStamp - last < 220) return;
    last = e.timeStamp;
    turn(next);
  }, { passive: false });

  /* File */
  const MAX = 40;
  const probes = Array.from({ length: MAX }, (_, i) => el("i", { class: "probe", "--i": i }));
  const cover = el("div", { class: "cover" }, el("b", {}), el("span", {}), el("span", {}));
  const desk = el("div", { class: "desk", "aria-hidden": "true", "--n": 0 }, el("div", { class: "folder" }), el("div", { class: "cast" }), ...probes, cover);
  const page = el("div", { class: "ban" });
  /** Same plane as the desk, in a layer of its own: the browser then has no sheet to cut these words with. */
  const marks = el("div", { class: "desk marks", "aria-hidden": "true" });
  stage.append(desk, marks, page);
  const sheets = new Map<string, HTMLElement>();
  /** Small, fixed disorder for each sheet, so that a stack looks like paper. */
  const jitter = (id: string, k: number): number => {
    let h = k * 7919;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return (h % 1000) / 500 - 1;
  };
  const tabText = (i: Item): HTMLElement[] => [
    el("b", {}, i.text.id.startsWith("AIA-A3") ? `III, ${i.text.paragraph}` : ref(i.text, lang)),
    el("span", {}, say(title(i.text)[lang].replace(/^Annexe? III[^:]*: */, ""))),
  ];

  function light(item?: Item): void {
    threads.classList.toggle("focus", !!item);
    for (const p of threads.querySelectorAll<SVGPathElement>("path")) p.classList.toggle("lit", !!item && (p.dataset.id === item.text.id || (p.classList.contains("in") && item.evidence.some((e) => String(e.line) === p.dataset.line))));
    rows.forEach((r, i) => r.classList.toggle("lit", !!item && item.evidence.some((e) => e.line === i + 1)));
    for (const [id, s] of sheets) s.classList.toggle("lit", id === item?.text.id);
  }

  function stack(items: Item[]): void {
    const keep = new Set(items.map((i) => i.text.id));
    let out = 0;
    for (const [id, s] of [...sheets].reverse()) {
      if (keep.has(id)) continue;
      sheets.delete(id);
      s.style.setProperty("--d", `${Math.min(out++ * 9, 260)}ms`);
      s.classList.add("away");
      setTimeout(() => s.remove(), still.matches ? 0 : 850);
    }
    let fresh = 0;
    items.forEach((item, i) => {
      const id = item.text.id;
      let s = sheets.get(id);
      if (!s) {
        const tab = el("div", { class: `tab${isGdpr(item.text) ? "" : " act"}${item.inForce ? "" : " later"}` }, ...tabText(item));
        s = el("div", { class: "sheet away", "--x": (jitter(id, 1) * 2.5).toFixed(1), "--y": (jitter(id, 2) * 1.5).toFixed(1), "--r": (jitter(id, 3) * 0.28).toFixed(2), "--i": i }, el("div", { class: "side" }), el("div", { class: "front" }, tab));
        s.addEventListener("pointerenter", () => { const now = current.items.find((x) => x.text.id === id); if (now) light(now); });
        s.addEventListener("pointerleave", () => light());
        sheets.set(id, s);
        desk.insertBefore(s, cover);
        s.getBoundingClientRect();
        s.style.setProperty("--d", `${fresh++ * 26}ms`);
      } else s.style.setProperty("--d", "0ms");
      s.style.setProperty("--i", String(i));
      s.querySelector<HTMLElement>(".tab")!.style.setProperty("--c", String(i % (Number(getComputedStyle(stage).getPropertyValue("--cols")) || 4)));
      s.classList.remove("away");
    });
    desk.style.setProperty("--n", String(items.length));
  }

  /** Short on the stack, « depuis mai 2018 », « en déc. 2027 ». The full date is in the list below. */
  const month = (iso: string, inForce: boolean): string => {
    const d = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
    return lang === "fr" ? `${inForce ? "depuis" : "en"} ${d}` : `${inForce ? "since" : "from"} ${d}`;
  };

  function dates(items: Item[]): void {
    marks.replaceChildren();
    let done = 0;
    for (const g of byDate(items)) {
      done += g.items.length;
      const d = el("p", { class: "date", "--i": done, "--m": g.items.length }, el("span", {}, el("b", {}, String(g.items.length)), month(g.date, g.inForce), g.items.length > 5 && el("small", {}, isGdpr(g.items[0].text) ? t.gdpr : t.act)));
      marks.append(d);
      d.getBoundingClientRect();
      d.classList.add("on");
    }
  }

  const linesOf = (a: Assessment): number[] => [...new Set(a.items.flatMap((i) => i.evidence.map((e) => e.line)))].sort((x, y) => x - y);

  function tie(draw: boolean): void {
    const box = section.getBoundingClientRect();
    const wide = getComputedStyle(section).display === "grid";
    const d = drum.getBoundingClientRect();
    const mid = d.top + d.height / 2 - box.top;
    const left = d.left - box.left;
    const right = d.right - box.left;
    const list = $("#listing").getBoundingClientRect();
    const codeBox = code.getBoundingClientRect();
    const lines = linesOf(current);
    const paths: SVGPathElement[] = [];
    const path = (data: Record<string, string>, shape: string, cls: string, delay: number): void => {
      const p = svg<SVGPathElement>("path");
      p.setAttribute("d", shape);
      p.setAttribute("pathLength", "1");
      p.setAttribute("class", cls);
      p.style.setProperty("--d", `${delay}ms`);
      Object.assign(p.dataset, data);
      paths.push(p);
    };
    for (const [line, pin] of pins) {
      const r = rows[line - 1].getBoundingClientRect();
      const y = r.top + r.height / 2;
      pin.style.top = `${y - list.top - pin.offsetHeight / 2}px`;
      pin.classList.toggle("on", lines.includes(line));
      if (!lines.includes(line)) continue;
      const x = codeBox.right - box.left;
      const py = y - box.top;
      if (!wide) path({ line: String(line) }, `M${x} ${py}C${x + 14} ${py} ${x + 12} ${mid - 20} ${right - 1} ${mid}`, "in", 0);
    }
    rows.forEach((r, i) => r.classList.toggle("tied", lines.includes(i + 1)));
    const at0 = stage.getBoundingClientRect();
    current.items.forEach((item, i) => {
      const target = current.ban ? { left: at0.left + page.offsetLeft, top: at0.top + page.offsetTop + page.offsetHeight * 0.4 } : probes[i].getBoundingClientRect();
      const x = target.left - box.left;
      const y = target.top - box.top;
      // Wide: the thread goes from the line of code to its sheet. Narrow: it passes behind the wheel, which lies between the two.
      const row = rows[item.evidence[0].line - 1].getBoundingClientRect();
      const [ax, ay] = [codeBox.right - box.left, row.top + row.height / 2 - box.top];
      const bend = (x - ax) * 0.55;
      const shape = wide ? `M${ax} ${ay}C${ax + bend} ${ay} ${x - bend} ${y} ${x} ${y}` : `M${left + 1} ${mid}C${left - 12} ${mid + 34} ${x - 14} ${y - 26} ${x} ${y}`;
      path({ id: item.text.id }, shape, "", 180 + i * 22);
    });
    threads.replaceChildren(...paths);
    if (!draw || still.matches) for (const p of paths) p.style.transition = "none";
    else threads.getBoundingClientRect();
    for (const p of paths) p.classList.add("drawn");
  }

  function read(): void {
    const a = current;
    const heading = $("#reading summary");
    heading.textContent = a.ban ? t.openBan : t.open;
    const where = (i: { evidence: { line: number }[] }): string => {
      const l = i.evidence.map((e) => e.line);
      return l.length > 1 ? t.lines(l.join(", ")) : t.line(String(l[0]));
    };
    const groups = byDate(a.items).flatMap((g) => {
      const when = since(g.date, g.inForce, lang);
      return [
        el("h3", {}, `${when[0].toUpperCase()}${when.slice(1)} (${g.items.length})`),
        el("ul", {}, ...g.items.map((i) => el("li", { onpointerenter: () => light(i), onpointerleave: () => light() }, el("a", { href: i.text.source_url, rel: "external" }, cite(i.text, lang)), `, ${say(i.when[lang])}. `, say(`${title(i.text)[lang]}${lang === "fr" ? " :" : ":"} ${said(i.text)[lang]} `), el("span", { class: "at" }, where(i))))),
      ];
    });
    const asked = (to: "team" | "lawyer", label: string): HTMLElement[] => {
      const list = a.questions.filter((q) => q.to === to);
      if (!list.length) return [];
      return [el("h3", {}, say(`${label} (${list.length})`)), el("ul", {}, ...list.map((q) => el("li", {}, say(`${q.ask[lang]} (${q.texts.map((x) => cite(x, lang)).join(" ; ")}) `), el("span", { class: "at" }, where(q)))))];
    };
    $("#reading-body").replaceChildren(...groups, ...asked("team", t.team), ...asked("lawyer", t.questions));
  }

  function show(animate: boolean): void {
    current = assess(findings, WHEEL[at], "both", today);
    const banned = !!current.ban;
    section.classList.toggle("placed", !animate);
    section.classList.toggle("banned", banned);
    threads.classList.toggle("stop", banned);
    light();
    stack(banned ? [] : current.items);
    dates(banned ? [] : current.items);
    const n = current.items.length;
    cover.children[0].textContent = t.file;
    cover.children[1].textContent = t.points(n);
    cover.children[2].textContent = say(t.asked(current.questions.length));
    if (current.ban) {
      const x = current.ban;
      const what = said(x.text)[lang].replace(/^[^:]*: /, "").split(/,? (?:sauf|except)/)[0].replace(/[.,]?$/, ".");
      const practice = what[0].toUpperCase() + what.slice(1);
      const from = since(x.text.applies_from, x.inForce, lang);
      page.replaceChildren(el("h2", {}, say(t.banned)), el("p", { class: "art" }, ref(x.text, lang)), el("p", {}, say(practice)), el("p", {}, say(t.except)), el("p", {}, say(t.exceptAsk)), el("p", {}, `${from[0].toUpperCase()}${from.slice(1)}.`));
    }
    $("#detail").replaceChildren(el("strong", { class: "cue" }, `${t.turn}. `), el("span", { class: "what" }, say(purpose(WHEEL[at]).detail[lang])), el("span", { class: "hidden" }, say(` ${current.ban ? t.banned : t.points(n)} ${current.ban ? ref(current.ban.text, lang) : ""}. ${t.unchanged}`)));
    labels.forEach((l, k) => {
      l.classList.toggle("on", k === at);
      l.classList.toggle("far", Math.abs(k - at) > 2);
      l.querySelector("input")!.checked = k === at;
    });
    up.disabled = at === 0;
    down.disabled = at === WHEEL.length - 1;
    tie(animate);
    read();
  }

  function turn(to: number, dragging = false): void {
    const next = clamp(to);
    if (next === at) return;
    at = next;
    section.classList.add("turned");
    drum.classList.remove("hint");
    if (!dragging) drum.style.setProperty("--turn", String(at));
    show(true);
  }

  show(false);
  let width = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === width) return;
    width = innerWidth;
    show(false);
  });
  document.fonts.ready.then(() => tie(false));
  setTimeout(() => { if (!section.classList.contains("turned")) drum.classList.add("hint"); }, 1600);
}
