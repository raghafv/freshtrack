import { describe, expect, it } from "vitest";
import { foodPhoto } from "./food-image";

describe("food photo matching", () => {
  it("uses spice photography for ground chilli powders and Indian names", () => {
    const spicePhoto = foodPhoto("masala");

    for (const name of [
      "red chilli powder",
      "red chili powder",
      "chilli powder",
      "chili powder",
      "lal mirch",
      "degi mirch",
      "kashmiri mirch",
      "mirch powder",
    ]) {
      expect(foodPhoto(name)).toBe(spicePhoto);
    }
  });

  it("keeps fresh green chillies matched to produce photography", () => {
    expect(foodPhoto("green chilli")).toBe(foodPhoto("chilli"));
    expect(foodPhoto("green chilli")).not.toBe(foodPhoto("masala"));
  });
});