// The one HTML layout for every mail the site sends. Table layout and inline style, because mail
// programs ignore the rest; no remote pictures, so the name is set in text. Everything that comes
// from outside (an address, a link) is escaped: it is data, never markup.
import { PRODUCT_NAME } from "../lib/brand";

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ESCAPES[c]!);

const NIGHT = "#0a0a0a";
const SOFT = "#636364";
const BRIGHT = "#fb923c";
const URL_ONLY = /^https?:\/\/\S+$/;
const URL_IN_TEXT = /(https?:\/\/[^\s<>"']+)/g;

/** A paragraph with its links made clickable, every other character escaped. */
function paragraph(text: string): string {
  return text
    .split(URL_IN_TEXT)
    .map((part, i) =>
      i % 2 === 1
        ? `<a href="${escapeHtml(part)}" style="color:${NIGHT};text-decoration:underline;">${escapeHtml(part)}</a>`
        : escapeHtml(part),
    )
    .join("")
    .replace(/\n/g, "<br>");
}

/**
 * The mail as HTML, from the same plain text that is sent beside it, so the two always agree.
 * A block that is only a link becomes the button (and stays visible below it as plain text);
 * a last line about the assessment goes to the small print.
 */
export function mailHtml(input: {
  subject: string;
  text: string;
  /** The button's words, for the first block that is only a link. */
  action?: string | undefined;
  site: string;
}): string {
  const blocks = input.text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  const body: string[] = [];
  let used = false;
  blocks.forEach((block, i) => {
    if (!used && URL_ONLY.test(block)) {
      used = true;
      const url = escapeHtml(block);
      body.push(
        `<tr><td style="padding:8px 0 4px;"><a href="${url}" style="display:inline-block;background:${BRIGHT};color:${NIGHT};font-weight:600;font-size:16px;line-height:20px;text-decoration:none;padding:14px 26px;border-radius:99px;">${escapeHtml(input.action ?? "Open the link")}</a></td></tr>`,
        `<tr><td style="padding:12px 0 20px;font-size:13px;line-height:19px;color:${SOFT};word-break:break-all;">Or copy this link into your browser:<br><a href="${url}" style="color:${SOFT};text-decoration:underline;">${url}</a></td></tr>`,
      );
      return;
    }
    const small =
      i === blocks.length - 1 && blocks.length > 1 && /indicative assessment/i.test(block);
    if (small) return;
    body.push(
      `<tr><td style="padding:0 0 16px;font-size:16px;line-height:25px;color:${NIGHT};">${paragraph(block)}</td></tr>`,
    );
  });
  const print = /indicative assessment/i.test(blocks.at(-1) ?? "") ? blocks.at(-1)! : "";
  const privacy = `${input.site.replace(/\/$/, "")}/privacy`;
  const name = escapeHtml(PRODUCT_NAME);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escapeHtml(input.subject)}</title>
<style>@media (prefers-color-scheme: dark){.card{background:#151515!important}.ink td,.ink a{color:#f2f2f2!important}.soft,.soft a{color:#b4b4b8!important}}</style></head>
<body style="margin:0;padding:0;background:#f4f4f5;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;font-family:Helvetica,Arial,sans-serif;">
<tr><td style="background:${NIGHT};border-radius:16px 16px 0 0;padding:22px 28px;color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.3px;">${name}<span style="color:${BRIGHT};">.</span></td></tr>
<tr><td class="card" style="background:#ffffff;border-radius:0 0 16px 16px;padding:28px;"><div class="ink">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body.join("")}</table>
</div>${print ? `<p class="soft" style="margin:8px 0 0;font-size:13px;line-height:19px;color:${SOFT};">${escapeHtml(print)} <a href="${escapeHtml(privacy)}" style="color:${SOFT};text-decoration:underline;">Privacy policy</a></p>` : `<p class="soft" style="margin:8px 0 0;font-size:13px;line-height:19px;color:${SOFT};"><a href="${escapeHtml(privacy)}" style="color:${SOFT};text-decoration:underline;">Privacy policy</a></p>`}</td></tr>
</table></td></tr></table></body></html>`;
}
