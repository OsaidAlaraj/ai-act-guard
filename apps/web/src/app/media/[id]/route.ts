import { siteStore } from "@aag/db";
import { database } from "../../../server/expert";

/** A picture the admin uploaded for a public page. The id is a hash of its bytes. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{16}$/.test(id)) return new Response(null, { status: 404 });
  const picture = await siteStore(await database()).image(id);
  if (!picture) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(picture.data, "base64")), {
    headers: {
      "content-type": picture.mime,
      // Same bytes always have the same address, so they can be kept for good. Never run as a page.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
