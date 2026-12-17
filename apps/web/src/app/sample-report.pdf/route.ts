import { samplePdf } from "../../server/sample-report";

export async function GET() {
  return new Response(new Uint8Array(await samplePdf()), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": 'attachment; filename="sample-report.pdf"',
      "cache-control": "public, max-age=3600",
    },
  });
}
