// Dev helper: the in-site Calm toggle. Turn it on mid-story, check the reload keeps the chapter,
// that calm layouts apply (no smooth scroll, stacked runway, no custom cursor), then turn it off.
// Usage: node scripts/calm-check.mjs [baseUrl] [outDir]
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:4173";
const out = args[1] ?? "shots-calm-toggle";
await mkdir(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
const ok = (c, m) => console.log(`${c ? "PASS" : "FAIL"}  ${m}`) || (c ? 0 : 1);
let fails = 0;

await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(4500);
const state = () =>
  page.evaluate(() => ({
    calm: document.documentElement.classList.contains("calm"),
    lenis: document.documentElement.classList.contains("lenis"),
    cursor: document.documentElement.classList.contains("has-cursor"),
    chapter: document.querySelector(".navpill__label")?.textContent,
    pressed: document.querySelector(".chrome__calm")?.getAttribute("aria-pressed"),
    hash: location.hash,
    runwayH: document.querySelector(".rw")?.getBoundingClientRect().height,
    trackDir: getComputedStyle(document.querySelector(".rw__track")).flexDirection,
  }));

const before = await state();
fails += ok(!before.calm && before.pressed === "false", `starts in full motion (calm=${before.calm}, aria-pressed=${before.pressed})`);

// go to Velvet, then flip Calm on
await page.evaluate(() => {
  const el = document.querySelector('[data-chapter="velvet"]');
  const box = el.parentElement.classList.contains("pin-spacer") ? el.parentElement : el;
  window.scrollTo(0, box.getBoundingClientRect().top + scrollY + 10);
});
await page.waitForTimeout(1500);
await Promise.all([page.waitForEvent("load"), page.click(".chrome__calm")]);
await page.waitForTimeout(4500);
const on = await state();
fails += ok(on.calm && on.pressed === "true", `Calm on after reload (calm=${on.calm}, aria-pressed=${on.pressed})`);
fails += ok(on.hash === "#velvet", `kept the chapter in the URL (${on.hash})`);
const where = await page.evaluate(() => {
  const r = document.querySelector('[data-chapter="velvet"]').getBoundingClientRect();
  return { top: Math.round(r.top), bottom: Math.round(r.bottom) };
});
fails += ok(where.top <= 40 && where.bottom > 0, `landed on Velvet (its top at ${where.top}px)`);
fails += ok(!on.lenis && !on.cursor, `native scroll and native cursor (lenis=${on.lenis}, custom cursor=${on.cursor})`);
fails += ok(on.trackDir === "column", `runway is a vertical stack (${on.trackDir})`);
await page.screenshot({ path: `${out}/calm-velvet.png` });
await page.evaluate(() => document.querySelector('[data-chapter="runway"]').scrollIntoView());
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/calm-runway.png` });

// persisted across a fresh visit, and applied before hydration
await page.goto(base, { waitUntil: "domcontentloaded" });
const early = await page.evaluate(() => document.documentElement.classList.contains("calm"));
fails += ok(early, "Calm is applied at first paint on a new visit");
await page.waitForTimeout(4500);

// and off again
await Promise.all([page.waitForEvent("load"), page.click(".chrome__calm")]);
await page.waitForTimeout(4500);
const off = await state();
fails += ok(!off.calm && off.pressed === "false" && off.lenis, `Calm off again, smooth scroll back (lenis=${off.lenis})`);

// OS reduced motion: the toggle shows on and can't be switched off
const os = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
await os.goto(base, { waitUntil: "networkidle" });
await os.waitForTimeout(3000);
const sys = await os.evaluate(() => {
  const b = document.querySelector(".chrome__calm");
  return { pressed: b.getAttribute("aria-pressed"), disabled: b.disabled };
});
fails += ok(sys.pressed === "true" && sys.disabled, `with OS reduced motion the toggle reads on and is locked (${JSON.stringify(sys)})`);

fails += ok(errors.length === 0, `no page errors ${errors.length ? JSON.stringify(errors) : ""}`);
console.log(fails ? `\n${fails} failed` : "\nall passed");
await browser.close();
process.exit(fails ? 1 : 0);
