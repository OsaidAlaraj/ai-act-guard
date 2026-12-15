import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; Next compiles them.
  // PGlite loads its own WebAssembly files, so it is not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  transpilePackages: ["@aag/engine", "@aag/gateway", "@aag/db"],
};

export default nextConfig;
