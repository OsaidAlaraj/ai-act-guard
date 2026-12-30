"use client";

import { Tick } from "../../brightline/ui";

/** Ticks or clears every box that belongs to the given form. */
export function SelectAll({ form }: { form: string }) {
  return (
    <Tick
      label="Select all"
      onChange={(event) => {
        const boxes = document.querySelectorAll<HTMLInputElement>(
          `input[name="id"][form="${form}"]`,
        );
        boxes.forEach((box) => (box.checked = event.target.checked));
      }}
    />
  );
}
