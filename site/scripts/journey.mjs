// Dev helper: record a real visit, top to bottom — the loader on its clock, then mouse-wheel
// scrolling (so Lenis, scrub lag and the WebGL layer all behave as for a visitor). Frames go in one
// folder per chapter, named by order, scroll position and the chapter's pin progress.
// Usage: node scripts/journey.mjs [baseUrl] [outDir] [--step=110] [--every=3]
import { chromium } from "@playwright/test";
import { mkdir, rm } from "node:fs/promises";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:3000";
const out = args[1] ?? "journey";
const step = Number(process.argv.find((a) => a.startsWith("--step="))?.slice(7) ?? 110);
const every = Number(process.argv.find((a) => a.startsWith("--every="))?.slice(8) ?? 3);
await rm(out, { recursive: true, force: true });

const browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

let n = 0;
const snap = async (dir, label) => {
  await mkdir(`${out}/${dir}`, { recursive: true });
  await page.screenshot({ path: `${out}/${dir}/${String(n++).padStart(4, "0")}-${label}.png` });
};

// 1 · the loader and hero intro, on their own clock
await page.goto(base, { waitUntil: "commit" });
const t0 = Date.now();
while (Date.now() - t0 < 6000) {
  await snap("00-load", `t${((Date.now() - t0) / 1000).toFixed(1)}s`);
  await page.waitForTimeout(250);
}

// 2 · the scroll, by wheel
const chapters = await page.evaluate(() =>
  Array.from(document.querySelectorAll("[data-chapter]")).map((el) => {
    const st = window.ScrollTrigger?.getAll().find((t) => t.trigger === el && t.pin);
    const box = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
    const r = box.getBoundingClientRect();
    return { id: el.dataset.chapter, top: r.top + scrollY, bottom: r.bottom + scrollY, start: st?.start, end: st?.end };
  }),
);
const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
console.log("height", max, chapters.map((c) => `${c.id}:${Math.round(c.top)}${c.start != null ? ` pin ${Math.round(c.start)}-${Math.round(c.end)}` : ""}`).join("  "));
await page.mouse.move(720, 450);

let i = 0;
let still = 0;
let last = -1;
while (still < 6) {
  await page.mouse.wheel(0, step);
  await page.waitForTimeout(40);
  if (++i % every) continue;
  const y = await page.evaluate(() => Math.round(scrollY));
  still = y === last ? still + 1 : 0;
  last = y;
  const idx = chapters.findLastIndex((c) => y + 450 >= c.top);
  const c = chapters[Math.max(0, idx)];
  const prog = c.start != null && y >= c.start && y <= c.end ? `p${Math.round(((y - c.start) / (c.end - c.start)) * 100)}` : "free";
  await snap(`${String(Math.max(0, idx) + 1).padStart(2, "0")}-${c.id}`, `y${y}-${prog}`);
}
// 3 · settle at the end
for (let k = 0; k < 6; k++) {
  await page.waitForTimeout(500);
  await snap("99-end", `settle${k}`);
}
console.log("frames:", n);
console.log("errors:", errors.length ? errors : "none");
await browser.close();
