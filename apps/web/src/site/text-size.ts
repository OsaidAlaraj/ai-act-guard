// The admin may make some texts on the front page smaller or larger. The choice is one of three
// names; the page maps each name to a fixed class, so no value from the data is ever put in a
// class or a style.
export const SIZE_CHOICES = ["small", "normal", "large"] as const;
export type TextSize = (typeof SIZE_CHOICES)[number];

/** The texts that can be sized: headings and paragraphs, outside lists, never labels or links. */
export const SIZED_TEXTS = [
  "hero.title",
  "gets.title",
  "gets.text",
  "sample.title",
  "sample.text",
  "customers.title",
  "customers.text",
  "partners.title",
  "partners.text",
  "pricing.title",
  "pricing.text",
  "faq.title",
  "contact.title",
  "contact.text",
] as const;

/** Anything that is not one of the three names is Normal. */
export const normalSize = (value: unknown): TextSize =>
  value === "small" || value === "large" ? value : "normal";

const CLASSES: Record<TextSize, string | undefined> = {
  small: "t-small",
  normal: undefined,
  large: "t-large",
};

/** The class for a sized text: none for Normal, so existing pages look exactly as before. */
export const sizeClass = (sizes: Record<string, unknown> | undefined, text: string) =>
  CLASSES[normalSize(sizes?.[text])];

export const NORMAL_SIZES: Record<string, TextSize> = Object.fromEntries(
  SIZED_TEXTS.map((t) => [t, "normal" as const]),
);
