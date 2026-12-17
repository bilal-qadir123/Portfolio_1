// Dev helper: tile every PNG in a folder into one labelled contact sheet.
// Usage: node scripts/contact-sheet.mjs <dir> <out.png> [cols=6] [thumbWidth=300]
import sharp from "sharp";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

const [dir, out, colsArg, wArg] = process.argv.slice(2);
const cols = Number(colsArg ?? 6);
const tw = Number(wArg ?? 300);
const files = (await readdir(dir)).filter((f) => f.endsWith(".png")).sort();
const first = await sharp(join(dir, files[0])).metadata();
const th = Math.round((first.height / first.width) * tw);
const lh = 22;
const rows = Math.ceil(files.length / cols);
const tiles = await Promise.all(
  files.map(async (f, i) => {
    const img = await sharp(join(dir, f)).resize(tw, th, { fit: "contain", background: "#000" }).toBuffer();
    const label = Buffer.from(`<svg width="${tw}" height="${lh}"><rect width="100%" height="100%" fill="#000"/><text x="6" y="16" font-family="Arial" font-size="13" fill="#fff">${f.replace(".png", "")}</text></svg>`);
    const x = (i % cols) * (tw + 6);
    const y = Math.floor(i / cols) * (th + lh + 6);
    return [{ input: label, left: x, top: y }, { input: img, left: x, top: y + lh }];
  }),
);
await sharp({ create: { width: cols * (tw + 6), height: rows * (th + lh + 6), channels: 3, background: "#222" } })
  .composite(tiles.flat())
  .png()
  .toFile(out);
console.log(out, files.length, "shots");
