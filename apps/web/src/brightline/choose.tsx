"use client";
// A small row of choices that lives in the address, so a filtered list can be linked to and survives a reload.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon, type IconName } from "./icons";
import { useSlide } from "./ui";

export function Choose({
  label,
  icon,
  name,
  options,
  value,
  empty = "",
}: {
  label: string;
  icon?: IconName;
  /** The query word this choice sets. */
  name: string;
  options: Readonly<Record<string, string>>;
  value: string;
  /** The option that means "no filter": it leaves the address clean. */
  empty?: string;
}) {
  const router = useRouter();
  const path = usePathname();
  const query = useSearchParams();
  const box = useSlide<HTMLDivElement>(value, "label:has(input:checked)");
  const pick = (v: string) => {
    const next = new URLSearchParams(query.toString());
    if (v === empty) next.delete(name);
    else next.set(name, v);
    const text = next.toString();
    router.replace(text ? `${path}?${text}` : path);
  };
  return (
    <fieldset className={icon ? "pick-i" : undefined}>
      <legend className={icon ? "sr" : undefined}>{label}</legend>
      {icon && (
        <span title={label} aria-hidden="true">
          <Icon name={icon} />
        </span>
      )}
      <div className="seg seg-slide" ref={box}>
        {Object.entries(options).map(([k, w]) => (
          <label key={k}>
            <input type="radio" name={name} checked={value === k} onChange={() => pick(k)} />
            <span>{w}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
