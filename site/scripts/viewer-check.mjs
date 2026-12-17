// Dev helper: drives the Open Post viewer (§7.2) and screenshots each step.
// Usage: node scripts/viewer-check.mjs [baseUrl] [outDir] [--mobile]
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "shots-viewer";
const mobile = process.argv.includes("--mobile");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: mobile, isMobile: mobile });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const log = (...a) => console.log(...a);
const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });

await page.goto(base, { waitUntil: "networkidle" });
await page.waitForTimeout(4500);

// 1 · open REMAX from its hero image, at rest after the arch has opened
const y = await page.evaluate(() => {
  const st = window.ScrollTrigger.getAll().find((t) => t.trigger?.id === "remax" && t.pin);
  const y = st ? st.start + (st.end - st.start) * 0.22 : document.getElementById("remax").offsetTop;
  window.scrollTo(0, y);
  return y;
});
await page.waitForTimeout(2200);
const before = await page.evaluate(() => scrollY);
await page.locator(".ql__hero-frame .worklink").click({ position: { x: 60, y: 60 } });
await page.waitForTimeout(180);
await shot("01-open-midflight");
await page.waitForTimeout(1000);
await shot("02-open");
log("url after open:", new URL(page.url()).pathname);

// profile row at the end of the REMAX viewer
await page.evaluate(() => document.querySelector(".op-profile")?.scrollIntoView({ block: "center" }));
await page.waitForTimeout(600);
await shot("03-profile");

// 2 · Esc: reverse Flip back to the origin (scroll the viewer back so the first media is on screen)
await page.evaluate(() => document.querySelector(".viewer").scrollTo(0, 0));
await page.waitForTimeout(300);
await page.keyboard.press("Escape");
await page.waitForTimeout(250);
await shot("04-close-midflight");
await page.waitForTimeout(900);
await shot("05-closed");
const after = await page.evaluate(() => scrollY);
log("url after close:", new URL(page.url()).pathname, "| scroll before/after:", before, after, "| requested:", Math.round(y));

// 3 · the book
await page.evaluate(() => window.__open?.("nobody-dances-like-michael"));
await page.locator("#moonwalk .openset").evaluate((a) => a.click());
await page.waitForTimeout(1300);
await shot("06-book-front");
await page.getByRole("button", { name: "Title page" }).click();
await page.waitForTimeout(1200);
await shot("07-book-open");
await page.getByRole("button", { name: "Back cover" }).click();
await page.waitForTimeout(1200);
await shot("08-book-back");

// 4 · pull to next (the book is the last project, so next wraps to the first)
await page.evaluate(() => { const v = document.querySelector(".viewer"); v.scrollTo(0, v.scrollHeight); });
await page.waitForTimeout(400);
if (!mobile) {
  await page.mouse.move(700, 500);
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 90); await page.waitForTimeout(50); }
  await page.waitForTimeout(40);
  await shot("09-pull-charged");
  await page.waitForTimeout(700);
  log("url after pull:", new URL(page.url()).pathname);
  await shot("10-after-pull");
}
await page.keyboard.press("Escape");
await page.waitForTimeout(900);
log("url after second close:", new URL(page.url()).pathname);

// 5 · deep link + "Enter the story"
await page.goto(`${base}/work/fashion/`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await shot("11-deeplink");
await page.getByRole("link", { name: "Enter the story" }).click();
await page.waitForTimeout(6000);
await shot("12-entered");
log("chapter after enter:", await page.evaluate(() => {
  const els = [...document.querySelectorAll("[data-chapter]")];
  return els.find((e) => { const r = e.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom >= innerHeight / 2; })?.id;
}), new URL(page.url()).hash);

log("errors:", errors.length ? errors : "none");
await browser.close();
