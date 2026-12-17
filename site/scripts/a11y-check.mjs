// Dev helper: axe-core audit of every route, after scrolling the story so all chapters have mounted.
// Usage: node scripts/a11y-check.mjs [baseUrl] [--calm] [--mobile]
import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";

const base = (process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "http://localhost:4173").replace(/\/$/, "");
const calm = process.argv.includes("--calm");
const mobile = process.argv.includes("--mobile");
const axe = await readFile(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  reducedMotion: calm ? "reduce" : "no-preference",
  hasTouch: mobile,
  isMobile: mobile,
});
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

async function audit(path, { scroll = false } = {}) {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  if (scroll) {
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await page.waitForTimeout(60);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
  }
  await page.addScriptTag({ content: axe });
  const res = await page.evaluate(async (story) => {
    // on the story, the background is the scroll-driven light arc: contrast is checked chapter by chapter below
    const r = await window.axe.run(document, { resultTypes: ["violations"], rules: { "color-contrast": { enabled: !story } } });
    return r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 6).map((n) => `${n.target.join(" ")} :: ${n.failureSummary?.split("\n").slice(1, 2).join(" ")}`),
      count: v.nodes.length,
    }));
  }, scroll);
  console.log(`\n### ${path}  (${res.length} rule${res.length === 1 ? "" : "s"} violated)`);
  for (const v of res) {
    console.log(`- [${v.impact}] ${v.id} ×${v.count}: ${v.help}`);
    for (const n of v.nodes) console.log(`    ${n}`);
  }
  return res;
}

/** contrast per chapter, scrolled into it, so axe sees the light arc's real background there */
async function contrastByChapter() {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(4500);
  const spots = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-chapter]")).map((el) => {
      const st = window.ScrollTrigger?.getAll().find((t) => t.trigger === el && t.pin);
      const top = el.getBoundingClientRect().top + scrollY;
      // the settled end of a pin shows its copy; unpinned chapters are read with their top in view
      return { id: el.dataset.chapter, y: st ? st.start + (st.end - st.start) * 0.97 : top };
    }),
  );
  if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ content: axe });
  const out = [];
  for (const s of spots) {
    await page.evaluate((y) => window.scrollTo(0, y), s.y);
    await page.waitForTimeout(1600);
    const v = await page.evaluate(async (id) => {
      const r = await window.axe.run(document.querySelector(`[data-chapter="${id}"]`), { runOnly: ["color-contrast"] });
      return r.violations.flatMap((x) => x.nodes.map((n) => `${n.target.join(" ")} :: ${n.failureSummary?.split("\n")[1]?.trim()}`));
    }, s.id);
    console.log(`  ${s.id.padEnd(10)} ${v.length ? v.length + " contrast issue(s)" : "ok"}`);
    for (const n of v) console.log(`      ${n}`);
    out.push(...v);
  }
  return out;
}

const all = [];
all.push(...(await audit("/", { scroll: true })));
all.push(...(await audit("/info/")));
all.push(...(await audit("/work/remax/")));
all.push(...(await audit("/work/alter-ego/")));
all.push(...(await audit("/does-not-exist/")));
console.log("\n### contrast, chapter by chapter");
const contrast = await contrastByChapter();
const critical = all.filter((v) => v.impact === "critical").length;
console.log(`\ncritical: ${critical}, serious: ${all.filter((v) => v.impact === "serious").length}`);
console.log(`in-chapter contrast issues: ${contrast.length}`);
console.log("page errors:", errors.length ? errors : "none");
await browser.close();
process.exit(critical ? 1 : 0);
