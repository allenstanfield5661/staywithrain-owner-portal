import { describe, expect, it } from "vitest";
import { PROPERTIES } from "../src/data/listings";
import { lookupListing, verificationCode } from "../src/lib/lookup";

describe("lookupListing", () => {
  it("returns a verified result for a known Airbnb link", () => {
    const result = lookupListing("https://www.airbnb.com/rooms/900000001");
    expect(result.kind).toBe("verified");
    if (result.kind === "verified") expect(result.property.id).toBe("sample-bayou-breezes");
  });

  it("matches the same home from its Vrbo link", () => {
    const result = lookupListing("https://www.vrbo.com/9000001");
    expect(result.kind).toBe("verified");
    if (result.kind === "verified") expect(result.property.id).toBe("sample-bayou-breezes");
  });

  it("matches an Airbnb /h/ slug", () => {
    expect(lookupListing("https://www.airbnb.com/h/sample-bayou-breezes").kind).toBe("verified");
  });

  it("returns pending for a home whose host has not verified", () => {
    expect(lookupListing("https://www.airbnb.com/rooms/900000005").kind).toBe("pending");
  });

  it("never matches an id that belongs to a different platform", () => {
    expect(lookupListing("https://www.vrbo.com/900000001").kind).toBe("not-found");
    expect(lookupListing("https://www.airbnb.com/rooms/9000001").kind).toBe("not-found");
  });

  it("returns not-found for unknown listings and error for bad input", () => {
    expect(lookupListing("https://www.airbnb.com/rooms/123456789").kind).toBe("not-found");
    expect(lookupListing("hello").kind).toBe("error");
  });

  it("only shows a direct link for verified records that have one", () => {
    for (const property of PROPERTIES) {
      if (property.verification.status === "verified") expect(property.direct).toBeDefined();
    }
  });

  it("keeps every demo record flagged as sample data with unique listing ids", () => {
    const airbnb = PROPERTIES.flatMap((p) => (p.airbnb ? [p.airbnb.id] : []));
    const vrbo = PROPERTIES.flatMap((p) => (p.vrbo ? [p.vrbo.id] : []));
    expect(new Set(airbnb).size).toBe(airbnb.length);
    expect(new Set(vrbo).size).toBe(vrbo.length);
    expect(PROPERTIES.every((p) => p.sample)).toBe(true);
  });
});

describe("verificationCode", () => {
  it("is stable and shaped like a code", () => {
    expect(verificationCode("airbnb:900000001")).toBe(verificationCode("airbnb:900000001"));
    expect(verificationCode("airbnb:900000001")).toMatch(/^COAST-[A-Z0-9]{6}$/);
  });
});
