import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";

let foreign: string[];
let errors: string[];
test.beforeEach(({ page }) => {
  foreign = [];
  errors = [];
  page.on("request", (r) => {
    if (!/^(http:\/\/localhost:5185\/|blob:|data:)/.test(r.url())) foreign.push(r.url());
  });
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => {
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});

const count = (page: Page) => page.locator(".sheet:not(.away)").count();
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("the wheel: the code stays, the file grows, then one page", async ({ page }) => {
  await page.goto("/");
  const code = await page.locator("#code").innerText();
  expect(await count(page)).toBe(1);
  for (const [use, n] of [["répondre aux clients", 16], ["noter des copies", 37], ["trier des CV", 38]] as const) {
    await page.getByRole("button", { name: "Usage suivant" }).click();
    await expect(page.getByRole("radio", { name: use })).toBeChecked();
    await expect(page.locator(".sheet:not(.away)")).toHaveCount(n);
    await expect(page.locator(".cover")).toContainText(`${n} points`);
    // The numbers beside the stack add up to the number on the cover
    const parts = await page.locator(".date b").allInnerTexts();
    expect(parts.reduce((s, x) => s + Number(x), 0)).toBe(n);
  }
  await page.getByRole("button", { name: "Usage suivant" }).click();
  await expect(page.locator(".ban")).toBeVisible();
  await expect(page.locator(".ban")).toContainText("5(1)(f)");
  expect(await count(page)).toBe(0);
  expect(await page.locator("#code").innerText()).toBe(code);
  await expect(page.locator("#unchanged")).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test("the wheel with the keyboard, and by dragging", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: "corriger l’orthographe" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "répondre aux clients" })).toBeChecked();
  const box = (await page.locator(".drum").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 92, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByRole("radio", { name: "trier des CV" })).toBeChecked();
});

test("a scroll that began on the page does not turn the wheel", async ({ page }) => {
  await page.goto("/");
  const spelling = page.getByRole("radio", { name: "corriger l’orthographe" });
  await page.locator(".drum").hover();
  await page.evaluate(() => new Promise((r) => { addEventListener("scroll", r, { once: true }); scrollBy(0, 20); }));
  await page.mouse.wheel(0, 40);
  await page.waitForTimeout(700);
  await expect(spelling).toBeChecked();
  await page.locator(".drum").hover();
  await page.waitForTimeout(500);
  await page.mouse.wheel(0, 40);
  await expect(page.getByRole("radio", { name: "répondre aux clients" })).toBeChecked();
});

test("a stored example becomes a draft, and the use changes it", async ({ page }) => {
  await page.goto("/");
  await page.locator("#repo").scrollIntoViewIfNeeded();
  await page.locator(".examples button").first().click();
  const draft = page.locator("#draft");
  await expect(draft.locator("h1")).toContainText("Resume-Screening-RAG-Pipeline");
  await expect(draft.locator("blockquote").first()).toContainText("Brouillon à faire vérifier par un avocat");
  await expect(draft).toContainText("annexe III, 4(a)");
  await expect(draft).toContainText("choisi par nous pour cet exemple");
  await expect(draft).toContainText("Exemple relu à la main");
  await page.getByLabel("À quoi sert ce code").selectOption("spelling");
  await expect(draft).not.toContainText("annexe III, 4(a)");
  await expect(draft).not.toContainText("choisi par nous pour cet exemple");
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test("a local folder is read in the browser and sent nowhere", async ({ page }) => {
  await page.goto("/");
  await page.locator("#repo").scrollIntoViewIfNeeded();
  await page.locator("input[type=file]").setInputFiles("fixtures/undeclared");
  await expect(page.locator("#state")).toContainText("3 fichiers lus, 2 usages");
  await expect(page.locator("#draft")).toContainText("src/triage.ts:5");
  // Nothing is declared in the visitor's place: no point, no question, nothing to export
  await expect(page.getByLabel("À quoi sert ce code")).toHaveValue("");
  await expect(page.locator("#draft")).toContainText("Aucun usage n’est déclaré");
  await expect(page.locator("#draft")).not.toContainText("Points applicables");
  await expect(page.getByRole("button", { name: "Télécharger" })).toBeHidden();
  await page.getByLabel("À quoi sert ce code").selectOption("cv");
  await expect(page.locator("#draft")).toContainText("Points applicables sous condition");
  await expect(page.getByRole("button", { name: "Télécharger" })).toBeVisible();
});

test("a wrong address says what to write", async ({ page }) => {
  await page.goto("/");
  await page.locator("#repo").scrollIntoViewIfNeeded();
  await page.getByLabel("Adresse du dépôt GitHub").fill("bonjour");
  await page.getByRole("button", { name: "Lire le dépôt" }).click();
  await expect(page.locator("#state")).toContainText("Écrivez une adresse");
});

test("a GitHub repository: only GitHub is asked", async ({ page }) => {
  const asked: string[] = [];
  await page.route(/github/, async (route) => {
    const url = route.request().url();
    asked.push(new URL(url).host);
    const headers = { "access-control-allow-origin": "*" };
    if (url.includes("/commits/")) return route.fulfill({ json: { sha: "0".repeat(40) }, headers });
    if (url.includes("/git/trees/")) return route.fulfill({ json: { tree: [{ path: "src/triage.ts", type: "blob", size: 400 }] }, headers });
    return route.fulfill({ body: readFileSync("fixtures/undeclared/src/triage.ts", "utf8"), headers });
  });
  await page.goto("/");
  await page.locator("#repo").scrollIntoViewIfNeeded();
  await page.getByLabel("Adresse du dépôt GitHub").fill("https://github.com/exemple/depot");
  await page.keyboard.press("Enter");
  await expect(page.locator("#draft a[href*='/src/triage.ts#L5']").first()).toBeVisible();
  expect(new Set(asked)).toEqual(new Set(["api.github.com", "raw.githubusercontent.com"]));
  foreign = foreign.filter((u) => !/^https:\/\/(api\.github|raw\.githubusercontent)\.com\//.test(u));
});

test("English", async ({ page }) => {
  await page.goto("/?lang=en");
  await expect(page.locator("h1")).toHaveText("Use this code to");
  await page.getByRole("button", { name: "Next use" }).click();
  await expect(page.locator(".cover")).toContainText("16 points to check");
});
