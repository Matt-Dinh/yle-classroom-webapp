import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Each dev server cleans its output on startup. Never share it across ports.
function outputDirectory(phase: string) {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return ".next";
  const port = Number(process.env.PORT);
  return Number.isInteger(port) && port > 0 && port !== 3000
    ? `.next-dev-${port}`
    : ".next-dev";
}

const nextConfig = (phase: string): NextConfig => ({
  distDir: outputDirectory(phase),
  serverExternalPackages: ["node:sqlite", "exceljs"],
  images: {
    unoptimized: true,
  },
});

export default nextConfig;
