import { describe, expect, it } from "vitest";
import { calculateSavings, type SavingsInput } from "../src/lib/savings";

const base: SavingsInput = {
  nightlyRate: 200,
  nightsPerStay: 3,
  bookingsPerYear: 20,
  platformPercent: 15,
  platformFlat: 0,
  directPercent: 3,
  directFlat: 0,
  guestSharePercent: 50,
  doors: 1,
};

describe("calculateSavings", () => {
  it("computes per-booking fees and saving", () => {
    const r = calculateSavings(base);
    expect(r.bookingSubtotal).toBe(600);
    expect(r.platformFeePerBooking).toBeCloseTo(90);
    expect(r.directFeePerBooking).toBeCloseTo(18);
    expect(r.savingPerBooking).toBeCloseTo(72);
  });

  it("nets the verification fee against annual savings", () => {
    const r = calculateSavings(base);
    expect(r.annualSaving).toBeCloseTo(1440);
    expect(r.annualVerification).toBe(25);
    expect(r.annualNetSaving).toBeCloseTo(1415);
  });

  it("splits the saving between guest and host", () => {
    const r = calculateSavings({ ...base, guestSharePercent: 25 });
    expect(r.guestDiscountPerBooking).toBeCloseTo(18);
    expect(r.hostKeepsPerBooking).toBeCloseTo(54);
  });

  it("scales verification cost by doors", () => {
    expect(calculateSavings({ ...base, doors: 10 }).annualVerification).toBe(250);
  });

  it("never reports a negative saving when direct costs more", () => {
    const r = calculateSavings({ ...base, directPercent: 20 });
    expect(r.savingPerBooking).toBe(0);
    expect(r.feeAsShareOfOneBooking).toBe(Infinity);
  });

  it("handles zero and bad input without NaN", () => {
    const r = calculateSavings({ ...base, nightlyRate: 0, nightsPerStay: Number.NaN, guestSharePercent: 500 });
    expect(Number.isNaN(r.savingPerBooking)).toBe(false);
    expect(r.guestDiscountPerBooking).toBe(0);
  });
});
