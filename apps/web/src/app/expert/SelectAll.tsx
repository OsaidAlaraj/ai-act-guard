"use client";

/** Ticks or clears every box that belongs to the given form. */
export function SelectAll({ form }: { form: string }) {
  return (
    <label className="select-all">
      <input
        type="checkbox"
        onChange={(event) => {
          const boxes = document.querySelectorAll<HTMLInputElement>(
            `input[name="id"][form="${form}"]`,
          );
          boxes.forEach((box) => (box.checked = event.target.checked));
        }}
      />
      Select all
    </label>
  );
}
