import type { NextConfig } from "next";

// Static export for GitHub Pages. The site is served from
// https://peterlu14.github.io/cp-test-analytics-demo/, so assets and links need
// the repo name as a base path. Set GITHUB_PAGES=true in CI; local dev/build
// stays at the root path.
const isPages = process.env.GITHUB_PAGES === "true";
const repo = "cp-test-analytics-demo";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  ...(isPages ? { basePath: `/${repo}`, assetPrefix: `/${repo}/` } : {}),
};

export default nextConfig;
