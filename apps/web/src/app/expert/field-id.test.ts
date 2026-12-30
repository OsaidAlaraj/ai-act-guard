import { describe, expect, it } from "vitest";
import { fieldIdOf } from "./field-id";

describe("fieldIdOf", () => {
  it("names the editor's field a refusal is about, counting list items from nought", () => {
    expect(fieldIdOf("hero › title: uses wording this product never uses (x)")).toBe(
      "f-hero-title",
    );
    expect(fieldIdOf("hero › rows[2] › why: is too long")).toBe("f-hero-rows-1-why");
  });

  it("names none when the refusal is not about one field", () => {
    expect(fieldIdOf("page: is missing")).toBeUndefined();
    expect(fieldIdOf("Could not save")).toBeUndefined();
  });
});
