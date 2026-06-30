import { interpolate } from "../src/i18n";

describe("ICU-style interpolation", () => {
  it("substitutes named params", () => {
    expect(interpolate("¥{amount}", { amount: "18,000" })).toBe("¥18,000");
    expect(interpolate("{count} jobs", { count: 3 })).toBe("3 jobs");
  });

  it("leaves unknown placeholders untouched", () => {
    expect(interpolate("Hi {name}", {})).toBe("Hi {name}");
  });

  it("returns the template unchanged with no params", () => {
    expect(interpolate("plain")).toBe("plain");
  });
});
