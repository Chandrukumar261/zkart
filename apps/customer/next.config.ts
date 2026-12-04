import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  outputFileTracingExcludes: {
    "*": [
      ".next/lock",
      "**/.next/lock",
      ".next/cache/**",
      "**/.next/cache/**",
      ".git/**",
      "dev.db*",
      ".env*",
    ],
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: [
    "better-sqlite3",
    "@prisma/adapter-better-sqlite3",
    "firebase-admin",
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
