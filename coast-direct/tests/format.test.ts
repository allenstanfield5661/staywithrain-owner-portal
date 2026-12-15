import { describe, expect, it } from "vitest";
import { formatMoney } from "../src/lib/savings";

describe("formatMoney", () => {
  it("drops cents for whole dollars and large amounts", () => {
    expect(formatMoney(25)).toBe("$25");
    expect(formatMoney(1415.4)).toBe("$1,415");
  });
  it("keeps cents for small fractional amounts", () => {
    expect(formatMoney(34.62)).toBe("$34.62");
  });
  it("shows n/a for non-finite values", () => {
    expect(formatMoney(Infinity)).toBe("n/a");
  });
});
