// Dev helper: walk the page with Tab and report every focus stop, flagging ones a sighted keyboard
// user couldn't see (zero size, hidden, transparent ancestors) and checking that the page scrolled to it.
// Usage: node scripts/tab-walk.mjs [baseUrl] [--calm] [--mobile] [--max=200]
import { chromium } from "@playwright/test";

const base = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "http://localhost:4173";
const calm = process.argv.includes("--calm");
const mobile = process.argv.includes("--mobile");
const max = Number(process.argv.find((a) => a.startsWith("--max="))?.slice(6) ?? 200);

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  reducedMotion: calm ? "reduce" : "no-preference",
});
await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(4500);

const seen = new Set();
let bad = 0;
for (let i = 0; i < max; i++) {
  await page.keyboard.press("Tab");
  await page.waitForTimeout(i === 0 ? 200 : 450);
  const info = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return null;
    const w = window;
    w.__tw = w.__tw ?? 0;
    const again = el.hasAttribute("data-tw");
    if (!again) el.setAttribute("data-tw", String(w.__tw++));
    const r = el.getBoundingClientRect();
    let op = 1;
    let hidden = false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      op *= Number(cs.opacity);
      if (cs.visibility === "hidden" || cs.display === "none") hidden = true;
    }
    const name = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("alt") || "").trim().replace(/\s+/g, " ").slice(0, 48);
    const chapter = el.closest("[data-chapter]")?.getAttribute("data-chapter") ?? (el.closest("[role=dialog]") ? "dialog" : "chrome");
    const inView = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    const path = `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`;
    return { again, path, name, chapter, w: Math.round(r.width), h: Math.round(r.height), op: +op.toFixed(2), hidden, inView, y: Math.round(scrollY) };
  });
  if (!info) { console.log(`${i}: (body)`); continue; }
  const key = `${info.path}|${info.name}|${info.chapter}|${i}`;
  if (info.again) { console.log(`${i}: wrapped back to ${info.path} "${info.name}"`); break; }
  seen.add(key);
  const problems = [];
  if (info.w < 2 || info.h < 2) problems.push("no size");
  if (info.hidden) problems.push("hidden");
  if (info.op < 0.5) problems.push(`opacity ${info.op}`);
  if (!info.inView) problems.push("off-screen");
  if (problems.length) bad++;
  console.log(`${String(i).padStart(3)} [${info.chapter}] ${info.path} "${info.name}" ${problems.length ? "  <-- " + problems.join(", ") : ""}`);
}
console.log(`\nstops: ${seen.size}, problems: ${bad}`);
await browser.close();
