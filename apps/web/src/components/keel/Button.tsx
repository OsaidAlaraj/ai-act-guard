import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary";

/** For a link that should look like a button. */
export const buttonClass = (variant: ButtonVariant) => `keel-btn keel-btn--${variant}`;

/** Flat: primary is solid accent, secondary is white with a hairline border. */
export function Button({
  variant,
  type = "button",
  ...rest
}: { variant: ButtonVariant } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={buttonClass(variant)} {...rest} />;
}
