// Project content. Descriptions come from Portfolio.pdf; where the PDF has none,
// the text is marked TODO and stays neutral (no client claims — see blueprint §16 #5).

import manifest from "./media-manifest.json";

export type ViewerMode = "carousel" | "story" | "single" | "profile" | "book";

export type Asset = {
  key: string; // "<group>/<slug>" in media-manifest.json
  alt: string;
};

export type AssetGroup = { mode: ViewerMode; label?: string; assets: Asset[] };

export type ChapterPalette = { bg: string; bg2?: string; ink: string; accent: string; skeleton: string };

export type Project = {
  slug: string;
  chapter: string; // short name shown in the nav pill
  title: string;
  description: string;
  skill: string;
  palette: ChapterPalette;
  groups: AssetGroup[];
  todo?: string;
};

export const projects: Project[] = [
  {
    slug: "remax",
    chapter: "Quiet luxury",
    title: "REMAX Furnitures",
    description:
      "A visual content series for REMAX, featuring sculptural furniture and curated interiors. The designs use minimal layouts, warm neutral tones and product-focused imagery to communicate balance, material, form and quiet luxury.",
    skill: "Social media design & campaign creatives",
    palette: { bg: "#E9DCCD", bg2: "#CDBBAA", ink: "#3A2418", accent: "#915026", skeleton: "#D9C9B8" },
    groups: [
      {
        mode: "carousel",
        label: "Carousel 01",
        assets: [
          { key: "remax/obsidian", alt: "Black marble console table with an oval cut-out on a warm beige backdrop, headline ‘Obsidian — sculptural design’." },
          { key: "remax/architectural-form", alt: "Close crop of the console’s ribbed arch detail, titled ‘01 Architectural form’." },
          { key: "remax/material-story", alt: "Macro view of the veined stone tabletop edge, titled ‘02 Material story’." },
          { key: "remax/curated-spaces", alt: "Console styled with a plant and a gold figurine, headline ‘Designed for curated spaces’." },
        ],
      },
      {
        mode: "carousel",
        label: "Carousel 02",
        assets: [
          { key: "remax/balance", alt: "Close-up of a stacked walnut sphere table base with the word ‘Balance’." },
          { key: "remax/sculpted-elegance", alt: "Minimal beige slide reading ‘Sculpted elegance — where form meets function’." },
          { key: "remax/stone-detail", alt: "Dark veined stone tabletop with a brass lamp base, photographed close." },
          { key: "remax/material-harmony", alt: "Amber glass lamp on a brass stem, headline ‘Material harmony’." },
          { key: "remax/quiet-luxury", alt: "Taupe slide reading ‘Quiet luxury — designed for refined interiors’." },
          { key: "remax/walnut-table", alt: "Walnut sphere side table with a black stone top and glass lamp, REMAX Furnitures wordmark." },
        ],
      },
      {
        mode: "single",
        assets: [
          { key: "remax/curated-interiors", alt: "Console and side table vignette with dried flowers, headline ‘Curated interiors’." },
        ],
      },
      {
        mode: "story",
        assets: [
          { key: "remax/chair-story", alt: "Story poster of a carved wooden armchair with patterned upholstery, headline ‘Chair — feel the moment, own the experience’." },
        ],
      },
      {
        mode: "profile",
        assets: [{ key: "remax/grid-mockup", alt: "Three REMAX posts shown side by side as they appear in a profile grid." }],
      },
    ],
  },
  {
    slug: "pcos-complete",
    chapter: "Complete",
    title: "PCOS Complete™",
    description:
      "A set of healthcare creatives for PCOS Complete™, designed to communicate product benefits, build trust and drive conversions through clear messaging, consistent branding and a clean, modern visual approach.",
    skill: "Meta ad creatives",
    palette: { bg: "#FDE7F3", ink: "#1B5036", accent: "#E33E8F", skeleton: "#F3CFE2" },
    groups: [
      {
        mode: "single",
        assets: [
          { key: "pcos/this-close", alt: "Pink ad: ‘You were this close to PCOS Complete™ — don’t leave it incomplete’, product box, ₹1,449 and a Buy now button." },
          { key: "pcos/aadhi-nahi", alt: "Bottle-green ad: ‘Aadhi nahi. Poori koshish.’ with the product box, ₹899 price and benefit icons." },
          { key: "pcos/ratio-40-1", alt: "Pink ad headlined ‘40:1’ explaining the myo-inositol to D-chiro-inositol ratio, with three product boxes." },
        ],
      },
    ],
  },
  {
    slug: "pregnancy-education",
    chapter: "Before birth",
    title: "Pregnancy education series",
    description:
      "A collection of educational healthcare designs focused on pregnancy and maternal wellness. These creatives simplify important pregnancy-related topics, using informative visuals, clear messaging and minimal layouts to make health information engaging and easy to understand.",
    skill: "Social media design & campaign creatives",
    palette: { bg: "#EEF3FF", bg2: "#DCE6FA", ink: "#22379A", accent: "#6F8DE8", skeleton: "#D3DDF5" },
    todo: "Confirm brand name (folder says Trimacare) — §16 #6",
    groups: [
      {
        mode: "single",
        assets: [
          { key: "trimacare/hear-before-birth", alt: "Infographic ‘Your baby can hear you before birth!’ with a fetus in a translucent blue sphere and a timeline of hearing milestones." },
          { key: "trimacare/progesterone-estrogen", alt: "Infographic comparing progesterone and estrogen and their roles in pregnancy, with molecule illustrations." },
          { key: "trimacare/hcg", alt: "Infographic ‘HCG — the pregnancy hormone’ with a uterus illustration and three facts." },
        ],
      },
    ],
  },
  {
    slug: "beauty",
    chapter: "The pour",
    title: "Beauty & skincare",
    description:
      "Product advertisements from a curated collection of creative work, each exploring different visual styles, typography, colour combinations and layouts to create engaging and impactful visuals.",
    skill: "Product detail pages (PDP) & A+ content",
    palette: { bg: "#582F16", ink: "#FCF5E6", accent: "#C58A55", skeleton: "#6B3F22" },
    groups: [
      {
        mode: "single",
        assets: [
          { key: "beauty/sleep-deep", alt: "Chocolate-brown poster ‘Sleep deep’: a lip sleeping pack jar with a thick chocolate pour." },
          { key: "beauty/bakina", alt: "Terracotta poster ‘Bakina cosmetics — new launch’ with an amber serum dropper bottle." },
          { key: "beauty/base", alt: "Poster with giant letters ‘BASE’ behind a primer tube topped with a swirl of foundation." },
          { key: "beauty/dot-key-bundle", alt: "Sage-green ad ‘Build your own bundle!’ showing three Dot & Key skincare products on plinths." },
          { key: "beauty/dot-key-trio", alt: "Diagonal pink, green and yellow composition ‘Tropical Trio’ with three moisturiser jars." },
        ],
      },
    ],
  },
  {
    slug: "jewellery",
    chapter: "Velvet",
    title: "Jewellery",
    description: "Jewellery campaign creatives exploring richness, texture and light.",
    todo: "Not in the PDF — needs one line of context from Prachi (§16 #5)",
    skill: "Social media design & campaign creatives",
    palette: { bg: "#5D0B14", bg2: "#173A28", ink: "#FCF5E6", accent: "#D4A64A", skeleton: "#6E1C24" },
    groups: [
      {
        mode: "story",
        assets: [
          { key: "jewellery/zevar-mahal-box", alt: "Story ad for Zevar Mahal: a gold choker in a red velvet box with trust badges." },
          { key: "jewellery/zevar-mahal-silk", alt: "Story ad ‘Zevar Mahal — the sparkle edit’ with gold earrings and pendant on cream silk." },
          { key: "jewellery/giva", alt: "Story ad ‘GIVA — Shine that feels like you’ with a rose-gold heart pendant and earrings." },
        ],
      },
      {
        mode: "single",
        assets: [
          { key: "jewellery/zevar-mahal-green", alt: "Square ad ‘Shine in gold — up to 30% off’ with gold and pearl jewellery on green velvet." },
        ],
      },
    ],
  },
  {
    slug: "fashion",
    chapter: "Runway",
    title: "Fashion",
    description:
      "Fashion campaign creatives from a curated collection of creative work — bold typography, editorial photography and layouts built to stop the scroll.",
    skill: "Social media design & campaign creatives",
    palette: { bg: "#2B2A33", ink: "#F2E7D6", accent: "#E8742A", skeleton: "#3A3944" },
    groups: [
      {
        mode: "single",
        assets: [
          { key: "fashion/morrow-denim", alt: "Morrow campaign ‘Denim, reworked — the blue edit, drop 01’ with a model in a denim corset and jeans." },
          { key: "fashion/kickshift", alt: "Kickshift campaign ‘Move different.’ with orange Neo-Runner 01 sneakers mid-stride." },
        ],
      },
      {
        mode: "story",
        assets: [
          { key: "fashion/vera-mode", alt: "Véra Mode story ‘Mid-season sale — up to 40% off’ with a model in a charcoal jumpsuit." },
        ],
      },
    ],
  },
  {
    slug: "thumbnails",
    chapter: "Clickbait",
    title: "Thumbnails",
    description: "YouTube thumbnails designed to win the click.",
    todo: "Not in the PDF — needs one line of context (§16 #5)",
    skill: "Banners & thumbnails",
    palette: { bg: "#111111", ink: "#FFFFFF", accent: "#FF2D2D", skeleton: "#262626" },
    groups: [
      {
        mode: "single",
        assets: [
          { key: "thumbnails/what-i-eat", alt: "Thumbnail ‘What I eat in a day?!’ with an excited creator, meal bowls and a laptop meal timeline." },
          { key: "thumbnails/recipe-challenge", alt: "Thumbnail ‘10 minute recipe challenge!’ with a stopwatch and a creator sitting on a giant pasta plate." },
          { key: "thumbnails/my-journey", alt: "Thumbnail ‘The truth about my journey!’ with a smiling creator against a brick wall." },
          { key: "thumbnails/routine", alt: "Thumbnail ‘This routine changed everything!’ with a smiling creator and red arrows." },
        ],
      },
    ],
  },
  {
    slug: "alter-ego",
    chapter: "Alter ego",
    title: "Alter Ego",
    description:
      "Editorial posters from a curated collection of creative work — duotones, collage, scribbles and type that break the rules.",
    skill: "Visual storytelling",
    palette: { bg: "#18218B", ink: "#F2E21A", accent: "#E1358D", skeleton: "#2A33A0" },
    groups: [
      {
        mode: "single",
        assets: [
          { key: "alter-ego/alter-ego", alt: "Ultramarine and yellow duotone portrait poster ‘Alter Ego’ with repeated type ‘Pra-chi Vis-ual’." },
          { key: "alter-ego/hanbon-niche", alt: "Hot-pink zine collage ‘Hanbon Niche Forever’ with torn paper, photo strips and stickers." },
          { key: "alter-ego/kpop-scribble", alt: "Red-toned portrait framed by chaotic red crayon scribbles and a tomato, on cream." },
          { key: "alter-ego/medicine-collage", alt: "Black-and-white collage with guitars, a vinyl record and mirror selfies titled ‘Medicine’." },
          { key: "alter-ego/miss-understood", alt: "Dark poster ‘Miss Understood’ with diary-style lyrics and photo-booth portraits." },
          { key: "alter-ego/music-star", alt: "Monochrome selfie poster with a blurred hot-pink star and small pink type." },
        ],
      },
    ],
  },
  {
    slug: "nobody-dances-like-michael",
    chapter: "Moonwalk",
    title: "Nobody Dances Like Michael",
    description:
      "A creative book cover project combining storytelling, illustration and typography to capture the magic of childhood, dance and music.",
    skill: "Book cover design",
    palette: { bg: "#0E1530", bg2: "#070B1C", ink: "#F2E7D6", accent: "#FCDFA3", skeleton: "#1A2244" },
    todo: "High-res cover files + spine needed (§16 #1)",
    groups: [
      {
        mode: "book",
        assets: [
          { key: "book/front", alt: "Front cover: a child in a black fedora moonwalking on a stage under a full moon, title ‘Nobody Dances Like Michael’." },
          { key: "book/inner", alt: "White title page: ‘Nobody Dances Like Michael — He walked on the moon and in our hearts’." },
          { key: "book/back", alt: "Back cover: the child sits on a hill watching the moon over a city at night, with a short blurb." },
        ],
      },
    ],
  },
];

export type ImageMeta = { width: number; height: number; variants: number[]; src: string };
export const media = manifest.images as Record<string, ImageMeta>;
export const atlas = manifest.atlas;

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const allAssets = (p: Project) => p.groups.flatMap((g) => g.assets);
