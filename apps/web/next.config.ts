import type { NextConfig } from "next";

const PDF_FONTS =
  "./node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-{400,500,600}-normal.woff";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; Next compiles them.
  // PGlite loads its own WebAssembly files, so it is not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Pictures for the public pages are uploaded through a server action (the limit there is 1.5 MB).
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // The PDF reads the site typeface from disk; tracing cannot see that on its own.
  outputFileTracingIncludes: {
    "/api/report": [PDF_FONTS],
    "/sample-report.pdf": [PDF_FONTS],
  },
  transpilePackages: ["@aag/engine", "@aag/gateway", "@aag/db"],
};

export default nextConfig;
