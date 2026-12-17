// Story order (blueprint §3.1). `bg`/`bg2`/`ink` drive the light arc; `tile` is the Grid index image.
export type Chapter = {
  id: string;
  label: string;
  bg: string;
  bg2?: string;
  ink: string;
  tile?: string; // media key
  project?: string; // project slug
  inGrid?: boolean;
};

export const chapters: Chapter[] = [
  { id: "hero", label: "Made you stop", bg: "#D5EBE4", ink: "#482816" },
  { id: "hello", label: "Hello", bg: "#DDEEE6", bg2: "#FCF5E6", ink: "#482816", tile: "about/portrait", inGrid: true },
  { id: "pinboard", label: "Experience", bg: "#D9ECE9", ink: "#482816", tile: "about/exp-laptop", inGrid: true },
  { id: "breath", label: "Selected work", bg: "#482816", ink: "#D9ECE9" },
  { id: "remax", label: "Quiet luxury", bg: "#E9DCCD", bg2: "#CDBBAA", ink: "#3A2418", tile: "remax/obsidian", project: "remax", inGrid: true },
  { id: "pcos", label: "Complete", bg: "#FDE7F3", ink: "#1B5036", tile: "pcos/aadhi-nahi", project: "pcos-complete", inGrid: true },
  { id: "birth", label: "Before birth", bg: "#EEF3FF", bg2: "#DCE6FA", ink: "#22379A", tile: "trimacare/hear-before-birth", project: "pregnancy-education", inGrid: true },
  { id: "pour", label: "The pour", bg: "#582F16", bg2: "#6B3A1E", ink: "#FCF5E6", tile: "beauty/sleep-deep", project: "beauty", inGrid: true },
  { id: "velvet", label: "Velvet", bg: "#5D0B14", bg2: "#173A28", ink: "#FCF5E6", tile: "jewellery/zevar-mahal-box", project: "jewellery", inGrid: true },
  { id: "runway", label: "Runway", bg: "#2B2A33", ink: "#F2E7D6", tile: "fashion/kickshift", project: "fashion", inGrid: true },
  { id: "clickbait", label: "Clickbait", bg: "#111111", ink: "#FFFFFF", tile: "thumbnails/recipe-challenge", project: "thumbnails", inGrid: true },
  { id: "alter", label: "Alter ego", bg: "#18218B", ink: "#F2E21A", tile: "alter-ego/alter-ego", project: "alter-ego", inGrid: true },
  { id: "moonwalk", label: "Moonwalk", bg: "#0E1530", bg2: "#070B1C", ink: "#F2E7D6", tile: "book/front", project: "nobody-dances-like-michael", inGrid: true },
  { id: "contact", label: "All caught up", bg: "#070B1C", bg2: "#0B0F22", ink: "#F2E7D6", inGrid: true },
];

export const chapterById = (id: string) => chapters.find((c) => c.id === id);
