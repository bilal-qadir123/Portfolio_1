// Asset pipeline (Phase 0).
// Reads the original files in ../Assets (never modified) + ./source-extracted,
// writes responsive AVIF/WebP into public/media/<group>/, a WebGL texture per
// image, the 8x8 feed atlas, and content/media-manifest.json.
//
// Usage: node scripts/optimize-images.mjs   (re-run whenever source assets change)

import sharp from "sharp";
import { mkdir, writeFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const ASSETS = path.resolve(ROOT, "..", "Assets");
const EXTRACTED = path.resolve(ROOT, "source-extracted");
const OUT = path.resolve(ROOT, "public", "media");
const WIDTHS = [480, 960, 1600];
const GL_MAX = 1280; // longest side of the WebGL texture

/** group -> [slug, source path] */
const SOURCES = {
  about: [
    ["portrait", path.join(EXTRACTED, "portrait.png")],
    ["exp-laptop", path.join(EXTRACTED, "exp-laptop.png")],
    ["exp-tower", path.join(EXTRACTED, "exp-tower.png")],
    ["exp-notebook", path.join(EXTRACTED, "exp-notebook.png")],
  ],
  remax: [
    ["obsidian", "Furniture/Post1_Carousel/Slide1.jpg.jpg"],
    ["architectural-form", "Furniture/Post1_Carousel/Slide2.jpg.jpg"],
    ["material-story", "Furniture/Post1_Carousel/Slide3.jpg.jpg"],
    ["curated-spaces", "Furniture/Post1_Carousel/Slide4.jpg.jpg"],
    ["balance", "Furniture/Post2_Carousel/Slide1.jpg.jpg"],
    ["sculpted-elegance", "Furniture/Post2_Carousel/Slide2.jpg.jpg"],
    ["stone-detail", "Furniture/Post2_Carousel/Slide3.jpg.jpg"],
    ["material-harmony", "Furniture/Post2_Carousel/Slide4.jpg.jpg"],
    ["quiet-luxury", "Furniture/Post2_Carousel/Slide5.jpg.jpg"],
    ["walnut-table", "Furniture/Post2_Carousel/Slide6.jpg.jpg"],
    ["curated-interiors", "Furniture/Post3_Static.jpg/Untitled design (11).jpg"],
    ["chair-story", "Furniture/Story_Poster.jpg/Untitled design (12).jpg"],
    ["grid-mockup", "Furniture/Grid_Mockup.jpg/Untitled design.jpg"],
  ],
  pcos: [
    ["this-close", "PCOS/WhatsApp Image 2026-12-03 at 12.40.52.jpeg"],
    ["aadhi-nahi", "PCOS/WhatsApp Image 2026-12-03 at 11.02.00.jpeg"],
    ["ratio-40-1", "PCOS/WhatsApp Image 2026-12-03 at 11.02.01.jpeg"],
  ],
  trimacare: [
    ["hear-before-birth", "Trimacare/Around 18 weeks Your baby may begin to hear sounds..png"],
    ["progesterone-estrogen", "Trimacare/Progesterone vs. Estrogen_ Their roles in pregnancy.png"],
    ["hcg", "Trimacare/Helps maintain the uterine lining and stops menstruation..png"],
  ],
  beauty: [
    ["sleep-deep", "social media post/Sleep deep.png"],
    ["bakina", "social media post/Bakina.png"],
    ["base", "social media post/Base.png"],
    ["dot-key-bundle", "social media post/Dot & Key green.png"],
    ["dot-key-trio", "social media post/Dot & Kry trio.png"],
  ],
  jewellery: [
    ["zevar-mahal-box", "jewlerry/Zevar Mahal.png"],
    ["zevar-mahal-silk", "jewlerry/Zevar mahal2.png"],
    ["zevar-mahal-green", "jewlerry/Zevar mehal3.jpeg"],
    ["giva", "jewlerry/Giva.png"],
  ],
  fashion: [
    ["morrow-denim", "New folder/DENIM, REWORKED. (1).png"],
    ["kickshift", "New folder/DENIM, REWORKED. (3).png"],
    ["vera-mode", "New folder/MID-SEASON SALE (1).png"],
  ],
  thumbnails: [
    ["what-i-eat", "thumbnail/WhatsApp Image 2026-04-11 at 13.30.43 (1).jpeg"],
    ["recipe-challenge", "thumbnail/WhatsApp Image 2026-04-11 at 13.30.43 (2).jpeg"],
    ["my-journey", "thumbnail/WhatsApp Image 2026-04-11 at 13.30.43.jpeg"],
    ["routine", "thumbnail/WhatsApp Image 2026-04-11 at 13.30.44.jpeg"],
  ],
  "alter-ego": [
    ["alter-ego", "cover poster/ALTER.png"],
    ["hanbon-niche", "cover poster/WhatsApp Image 2026-06-02 at 11.03.28 (1).jpeg"],
    ["kpop-scribble", "cover poster/WhatsApp Image 2026-06-02 at 11.03.28.jpeg"],
    ["medicine-collage", "cover poster/WhatsApp Image 2026-06-02 at 11.03.29.jpeg"],
    ["miss-understood", "cover poster/miss understood.jpeg"],
    ["music-star", "cover poster/music.png"],
  ],
  book: [
    ["front", "Book COver/Screenshot 2026-12-05 234655.png"],
    ["inner", "Book COver/Screenshot 2026-12-05 234716.png"],
    ["back", "Book COver/Screenshot 2026-12-05 234734.png"],
  ],
};

const resolveSrc = (p) => (path.isAbsolute(p) ? p : path.join(ASSETS, p));

async function processOne(group, slug, src) {
  const dir = path.join(OUT, group);
  await mkdir(dir, { recursive: true });
  const img = sharp(src, { failOn: "none" }).rotate();
  const meta = await img.metadata();
  const { width, height } = meta;
  const widths = [...new Set(WIDTHS.map((w) => Math.min(w, width)))];
  const variants = [];
  for (const w of widths) {
    const base = path.join(dir, `${slug}-${w}`);
    const resized = sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).removeAlpha();
    await resized.clone().avif({ quality: 58, effort: 5 }).toFile(`${base}.avif`);
    await resized.clone().webp({ quality: 82 }).toFile(`${base}.webp`);
    variants.push(w);
  }
  // WebGL texture: one WebP, longest side <= GL_MAX
  await sharp(src)
    .rotate()
    .resize({ width: GL_MAX, height: GL_MAX, fit: "inside", withoutEnlargement: true })
    .removeAlpha()
    .webp({ quality: 85 })
    .toFile(path.join(dir, `${slug}-gl.webp`));
  return { group, slug, width, height, variants, src: `/media/${group}/${slug}` };
}

async function buildAtlas(items) {
  // 8x8 grid of 512px cells (4096²). Feed previews are decorative thumbnails,
  // so cells are cover-cropped; the work itself is always shown uncropped elsewhere.
  const CELL = 512;
  const GRID = 8;
  const work = items.filter((i) => i.group !== "about" && i.slug !== "grid-mockup");
  const composites = [];
  const slots = [];
  for (let i = 0; i < Math.min(work.length, GRID * GRID); i++) {
    const it = work[i];
    const buf = await sharp(resolveSrc(it.source))
      .rotate()
      .resize(CELL, CELL, { fit: "cover", position: "attention" })
      .removeAlpha()
      .toBuffer();
    composites.push({ input: buf, left: (i % GRID) * CELL, top: Math.floor(i / GRID) * CELL });
    slots.push(`${it.group}/${it.slug}`);
  }
  await sharp({ create: { width: CELL * GRID, height: CELL * GRID, channels: 3, background: "#C9D6D1" } })
    .composite(composites)
    .webp({ quality: 78 })
    .toFile(path.join(OUT, "feed-atlas.webp"));
  // half-size atlas for phones and weaker GPUs (16 MB of texture memory instead of 64 MB)
  await sharp(path.join(OUT, "feed-atlas.webp"))
    .resize(CELL * GRID / 2)
    .webp({ quality: 80 })
    .toFile(path.join(OUT, "feed-atlas-2048.webp"));
  return { grid: GRID, cell: CELL, count: slots.length, slots };
}

const results = [];
for (const [group, list] of Object.entries(SOURCES)) {
  for (const [slug, rel] of list) {
    const src = resolveSrc(rel);
    await stat(src); // fail loudly if a source moved
    const r = await processOne(group, slug, src);
    results.push({ ...r, source: rel });
    console.log(`✓ ${group}/${slug}  ${r.width}×${r.height}`);
  }
}
const atlas = await buildAtlas(results);
console.log(`✓ feed atlas: ${atlas.count} slots`);

const manifest = {
  generated: new Date().toISOString(),
  images: Object.fromEntries(
    results.map(({ group, slug, width, height, variants, src }) => [
      `${group}/${slug}`,
      { width, height, variants, src },
    ]),
  ),
  atlas,
};
await mkdir(path.join(ROOT, "content"), { recursive: true });
await writeFile(path.join(ROOT, "content", "media-manifest.json"), JSON.stringify(manifest, null, 2));
console.log("✓ content/media-manifest.json");
