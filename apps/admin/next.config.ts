import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  images: {
    unoptimized: true,
  },
  serverExternalPackages: [
    "better-sqlite3",
    "@prisma/adapter-better-sqlite3",
  ],
  webpack: (config) => {
    config.resolve.alias["@zkart/core"] = path.resolve(
      process.cwd(),
      "../../packages/core/src",
    );
    return config;
  },
};

export default nextConfig;
