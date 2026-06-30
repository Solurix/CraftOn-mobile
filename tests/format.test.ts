import { formatTime, formatYen } from "../src/lib/format";

describe("format", () => {
  it("formats JPY as integer yen with grouping", () => {
    expect(formatYen(18000)).toBe("¥18,000");
    expect(formatYen(0)).toBe("¥0");
    expect(formatYen(1234567)).toBe("¥1,234,567");
  });

  it("rounds non-integer yen (money is integer JPY)", () => {
    expect(formatYen(999.6)).toBe("¥1,000");
  });

  it("trims time to HH:MM", () => {
    expect(formatTime("08:00:00")).toBe("08:00");
    expect(formatTime("17:30")).toBe("17:30");
  });
});
