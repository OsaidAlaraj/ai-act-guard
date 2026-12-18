// Writes docs/lawyer-review-pack.md. Usage: pnpm exec tsx scripts/gen-review-pack.ts
import { writeFileSync } from "node:fs";
import { buildReviewPack } from "./review-pack";

writeFileSync(new URL("../docs/lawyer-review-pack.md", import.meta.url), buildReviewPack());
console.log("wrote docs/lawyer-review-pack.md");
