import type { NextConfig } from "next";

// Fully static site (blueprint §13.4). Cache Components / Partial Prefetching are
// not supported with `output: "export"`, so they stay off.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true }, // images are pre-optimised by scripts/optimize-images.mjs
  reactStrictMode: true,
};

export default nextConfig;
