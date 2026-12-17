// Dev helper: screenshot every chapter at several scroll offsets.
// Usage: node scripts/shoot.mjs [baseUrl] [outDir] [--mobile | --tablet | --tablet-land] [--calm] [--only=id,id] [--fracs=0.9,1,1.1]
// (fracs > 1 shoot past a pinned chapter's end, in units of its pin length)
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:4173";
const out = process.argv[3] ?? "shots";
const mobile = process.argv.includes("--mobile");
const tablet = process.argv.includes("--tablet");
const tabletLand = process.argv.includes("--tablet-land");
const touch = mobile || tablet || tabletLand;
const calm = process.argv.includes("--calm");
await mkdir(out, { recursive: true });

// new headless mode with the real GPU, so the WebGL layer renders as it would for a visitor
const browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : tablet ? { width: 820, height: 1180 } : tabletLand ? { width: 1180, height: 820 } : { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: calm ? "reduce" : "no-preference",
  hasTouch: touch,
  isMobile: touch,
});
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/00-loader.png` });
await page.waitForTimeout(4000);
await page.screenshot({ path: `${out}/01-hero.png` });

const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7)?.split(",");
const chapters = await page.evaluate(() => {
  const ST = window.ScrollTrigger;
  return Array.from(document.querySelectorAll("[data-chapter]")).map((el) => {
    const st = ST?.getAll().find((t) => t.trigger === el && t.pin);
    const r = el.getBoundingClientRect();
    return st
      ? { id: el.dataset.chapter, start: st.start, end: st.end }
      : { id: el.dataset.chapter, start: r.top + scrollY - innerHeight * 0.3, end: r.top + scrollY };
  });
});
let n = 2;
for (const c of chapters) {
  if (only && !only.includes(c.id)) continue;
  const custom = process.argv.find((a) => a.startsWith("--fracs="))?.slice(8)?.split(",").map(Number);
  const fracs = custom ?? (c.end - c.start > 950 ? [0.05, 0.3, 0.55, 0.8] : [1]);
  for (const f of fracs) {
    const y = c.start + (c.end - c.start) * f;
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${String(n).padStart(2, "0")}-${c.id}-${Math.round(f * 100)}.png` });
    n++;
  }
}
console.log("chapters:", chapters.map((c) => c.id).join(", "));
console.log("errors:", errors.length ? errors : "none");
await browser.close();
