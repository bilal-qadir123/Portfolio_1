// All site copy that isn't project-specific. Source: Portfolio.pdf (pages 1–5, 12).
// Edit text here — components never hard-code copy.

export const site = {
  name: "Prachi Gupta",
  roles: ["Graphic designer", "Social media designer", "Visual content creator"],
  thesis: "Made you stop.",
  sticker: "By Prachi Gupta",
  url: "https://prachigupta.design", // TODO(§16): confirm domain
  description:
    "Prachi Gupta is a graphic and social media designer creating social media creatives, digital advertisements, PDP designs, banners and visual content.",

  hello: {
    greeting: ["Hello,", "I’m Prachi."],
    bio: [
      "I’m a graphic designer with experience in creating social media creatives, digital advertisements, PDP designs, banners and visual content.",
      "I enjoy turning ideas into clean, engaging and visually appealing designs that communicate a brand’s story effectively.",
    ],
    softSkills:
      "I bring creative problem-solving, effective communication, visual storytelling, adaptability and collaboration, and attention to detail to every brief.",
    stats: [
      { value: 500, suffix: "+", label: "designs created" },
      { value: 3, suffix: "+", label: "design projects" },
      { value: 2, suffix: "+", label: "internship experiences" }, // TODO(§16 #8): confirm wording
    ],
  },

  experience: [
    {
      role: "Graphic Designer",
      company: "CollegeTips.in",
      dates: "Jun 2025 – Jul 2025",
      summary: "Created social media posts for digital awareness and content campaigns.",
      image: "about/exp-notebook",
    },
    {
      role: "Social Media Manager / Graphic Designer",
      company: "Tanuja Estates and Media",
      dates: "Mar 2026 – May 2026",
      summary: "Created social media posts, stories and carousel designs for real estate marketing.",
      image: "about/exp-tower",
    },
    {
      role: "Graphic Designer Executive",
      company: "Imarti Immersive Marketing",
      dates: "Aug 2026 – Present",
      summary: "Created social media creatives, Meta ad assets and PDP designs for brand communication.",
      image: "about/exp-laptop",
    },
  ],

  hardSkills: [
    "Social media design & campaign creatives",
    "Meta ad creatives",
    "Product detail pages (PDP) & A+ content",
    "Banners & thumbnails",
    "Book cover design",
  ],
  softSkills: [
    "Creative problem-solving",
    "Effective communication",
    "Visual storytelling",
    "Adaptability & collaboration",
    "Attention to detail",
  ],
  tools: [
    { name: "Canva", note: null },
    { name: "Photoshop", note: null },
    { name: "Illustrator", note: "beginner" },
    { name: "Figma", note: null },
    { name: "CapCut", note: null },
    { name: "VN", note: null },
  ],

  contact: {
    headline: "Let’s work together?",
    caughtUp: "You’re all caught up.",
    email: "pgprachi00@gmail.com",
    linkedin: "https://bit.ly/4tFzgr6", // TODO(§16 #7): full LinkedIn URL
    location: "Greater Noida, UP",
    phone: null as string | null, // hidden by default (§16 #7)
  },
} as const;

export type Site = typeof site;
