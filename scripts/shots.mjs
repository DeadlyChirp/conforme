// Screenshots of every state at 375 and 1280 px into .shots/. Usage: node scripts/shots.mjs [prefix]. Needs a build.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const prefix = process.argv[2] ?? "";
mkdirSync(".shots", { recursive: true });
const server = spawn(process.execPath, ["scripts/serve.mjs"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 900));
const browser = await chromium.launch();
try {
  for (const [name, width, height] of [["phone", 375, 740], ["desk", 1280, 800]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: name === "phone" ? 2 : 1, locale: "fr-FR", hasTouch: name === "phone" });
    const page = await context.newPage();
    page.on("console", (m) => m.type() === "error" && console.log(name, "console:", m.text()));
    page.on("pageerror", (e) => console.log(name, "error:", e.message));
    await page.goto("http://localhost:5185/");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const shot = (n) => page.screenshot({ path: `.shots/${prefix}${name}-${n}.png` });
    await shot("0-open");
    for (const [i, use] of ["support", "grading", "cv", "emotion"].entries()) {
      await page.getByRole("button", { name: "Usage suivant" }).click();
      if (use === "cv" || use === "emotion") { await page.waitForTimeout(330); await shot(`${i + 1}-${use}-mid`); }
      await page.waitForTimeout(1900);
      await shot(`${i + 1}-${use}`);
    }
    await page.locator("#repo").scrollIntoViewIfNeeded();
    const example = page.locator(".examples button").first();
    if (await example.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
      await example.click();
      await page.waitForTimeout(400);
    }
    await page.screenshot({ path: `.shots/${prefix}${name}-5-page.png`, fullPage: true });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) console.log(name, "scrolls sideways by", wide);
    await context.close();
  }
} finally {
  await browser.close();
  server.kill();
}
