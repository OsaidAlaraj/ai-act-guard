import type { NextConfig } from "next";

const PDF_FONTS =
  "./node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-{400,500,600}-normal.woff";

const nextConfig: NextConfig = {
  // Do not say what serves the site, and do not let another site frame it.
  poweredByHeader: false,
  headers: async () => [
    // Later entries win for a header of the same name: a download may not run in the page.
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Content-Security-Policy",
          value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
        },
      ],
    },
    {
      source: "/api/:scope(help|expert-help)/:id/files/:fileId",
      headers: [{ key: "Content-Security-Policy", value: "sandbox" }],
    },
  ],
  // Workspace packages ship TypeScript source; Next compiles them.
  // PGlite loads its own WebAssembly files, so it is not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Pictures for the public pages are uploaded through a server action (the limit there is 1.5 MB).
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // The PDF typeface and the database migrations are read from disk; tracing cannot see either.
  outputFileTracingIncludes: {
    "/**": ["../../packages/db/migrations/**/*"],
    "/api/report": [PDF_FONTS],
    "/sample-report.pdf": [PDF_FONTS],
  },
  transpilePackages: ["@aag/engine", "@aag/gateway", "@aag/db"],
};

export default nextConfig;
