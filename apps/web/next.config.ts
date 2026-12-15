import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; Next compiles them.
  // PGlite loads its own WebAssembly files, so it is not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Pictures for the public pages are uploaded through a server action (the limit there is 1.5 MB).
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  transpilePackages: ["@aag/engine", "@aag/gateway", "@aag/db"],
};

export default nextConfig;
