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
  for (const [use, n] of [["répondre aux clients", 14], ["noter des copies", 29], ["trier des CV", 30]] as const) {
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

test("a stored example becomes a draft, and the use changes it", async ({ page }) => {
  await page.goto("/");
  await page.locator("#repo").scrollIntoViewIfNeeded();
  await page.locator(".examples button").first().click();
  const draft = page.locator("#draft");
  await expect(draft.locator("h1")).toContainText("Resume-Screening-RAG-Pipeline");
  await expect(draft.locator("blockquote").first()).toContainText("Brouillon à faire vérifier par un avocat");
  await expect(draft).toContainText("annexe III, 4(a)");
  await page.getByLabel("À quoi sert ce code").selectOption("spelling");
  await expect(draft).not.toContainText("annexe III, 4(a)");
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

test("a local folder is read in the browser and sent nowhere", async ({ page }) => {
  await page.goto("/");
  await page.locator("#repo").scrollIntoViewIfNeeded();
  await page.locator("input[type=file]").setInputFiles("fixtures/undeclared");
  await expect(page.locator("#state")).toContainText("2 fichiers lus, 2 usages");
  await expect(page.locator("#draft")).toContainText("src/triage.ts:5");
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
  await expect(page.locator("h1")).toHaveText("This code is used to");
  await page.getByRole("button", { name: "Next use" }).click();
  await expect(page.locator(".cover")).toContainText("14 points to check");
});
