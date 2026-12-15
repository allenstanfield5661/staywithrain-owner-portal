import { describe, expect, it, vi } from "vitest";
import { runLookup, type LookupDeps } from "../server/lookupCore";
import type { Candidate } from "../src/lib/directMatch";
import type { VerifiedRecord } from "../src/lib/apiTypes";

const record: VerifiedRecord = {
  id: 1,
  platform: "airbnb",
  listingRef: "1409670421964287468",
  listingUrl: "https://www.airbnb.com/rooms/1409670421964287468",
  title: "Bonito Breeze",
  town: "Ocean Springs",
  directUrl: "https://book.example-host.com/property-details/abc/bonito-breeze",
  method: "search-match",
  notes: "",
  verifiedAt: "2026-12-14T00:00:00.000Z",
};

const bonitoPlatformHit: Candidate = {
  title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool - Houses for Rent in Ocean Springs, Mississippi, United States - Airbnb",
  url: "https://www.airbnb.com/rooms/1409670421964287468",
  snippet: "Entire home. 3 bedrooms",
};

const bonitoDirect: Candidate = {
  title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool | MCH Properties",
  url: "https://book.mchpropertiesgroup.com/property-details/9b62/bonito-breeze-private-3br-coastal-oasis-pool",
  snippet: "7 guests 3 bedrooms Ocean Springs, MS",
};

function deps(overrides: Partial<LookupDeps> = {}): LookupDeps {
  return { findVerified: async () => undefined, search: null, ...overrides };
}

describe("runLookup", () => {
  it("returns an existing verification without searching", async () => {
    const search = vi.fn();
    const result = await runLookup(
      { url: "https://www.airbnb.com/rooms/1409670421964287468" },
      deps({ findVerified: async () => record, search }),
    );
    expect(result).toEqual({ kind: "verified", record });
    expect(search).not.toHaveBeenCalled();
  });

  it("rejects links it cannot read", async () => {
    const result = await runLookup({ url: "https://abnb.me/xyz" }, deps());
    expect(result.kind).toBe("error");
  });

  it("says search is unavailable when no provider is configured", async () => {
    const result = await runLookup({ url: "https://www.vrbo.com/9000001" }, deps());
    expect(result).toMatchObject({ kind: "search-unavailable", platform: "vrbo", reference: "9000001" });
  });

  it("resolves the listing from search results, then finds the direct page", async () => {
    const queries: string[] = [];
    const search = async (q: string) => {
      queries.push(q);
      return q.startsWith("site:airbnb.com") ? [bonitoPlatformHit] : [bonitoDirect, bonitoPlatformHit];
    };
    const result = await runLookup({ url: "https://www.airbnb.com/rooms/1409670421964287468" }, deps({ search }));
    expect(queries[0]).toBe("site:airbnb.com/rooms/1409670421964287468");
    expect(result.kind).toBe("found");
    if (result.kind === "found") {
      expect(result.best.url).toContain("mchpropertiesgroup.com");
      expect(result.listing).toMatchObject({ title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool", town: "Ocean Springs", bedrooms: 3 });
    }
  });

  it("asks for details when the platform page is not in search results", async () => {
    const result = await runLookup({ url: "https://www.airbnb.com/rooms/123456789" }, deps({ search: async () => [] }));
    expect(result).toMatchObject({ kind: "needs-details", platform: "airbnb", reference: "123456789" });
  });

  it("does not take a search hit for a different listing id", async () => {
    const other: Candidate = { ...bonitoPlatformHit, url: "https://www.airbnb.com/rooms/99999999999" };
    const result = await runLookup({ url: "https://www.airbnb.com/rooms/1409670421964287468" }, deps({ search: async () => [other] }));
    expect(result.kind).toBe("needs-details");
  });

  it("stops at listings outside Mississippi", async () => {
    const tennessee: Candidate = {
      title: "Lake Cabin - Cabins for Rent in Gatlinburg, Tennessee, United States - Airbnb",
      url: "https://www.airbnb.com/rooms/555555555",
    };
    const search = vi.fn(async () => [tennessee]);
    const result = await runLookup({ url: "https://www.airbnb.com/rooms/555555555" }, deps({ search }));
    expect(result).toMatchObject({ kind: "outside-area", state: "Tennessee" });
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("returns none when only platforms show up for a typed title", async () => {
    const search = async () => [bonitoPlatformHit, { title: "Expedia", url: "https://www.expedia.com/x" }];
    const result = await runLookup(
      { url: "https://www.airbnb.com/rooms/123456789", title: "Southern Exposure", town: "Ocean Springs" },
      deps({ search }),
    );
    expect(result).toMatchObject({ kind: "none", listing: { title: "Southern Exposure", town: "Ocean Springs" } });
  });

  it("matches a Vrbo link by id in search results", async () => {
    const hit: Candidate = {
      title: "Sea Breeze 310 | Condo Directly on the Beach! - Biloxi | Vrbo",
      url: "https://www.vrbo.com/5232047",
      snippet: "Sleeps 4, 2 bedrooms",
    };
    const direct: Candidate = {
      title: "Sea Breeze 310 | Dunn Deals Properties & Vacation Rentals",
      url: "https://www.vacationsgulfcoast.com/biloxi-gulfport-vacation-rentals/sea-breeze-310",
      snippet: "2 bedrooms 2 baths Biloxi. Booking direct ensures the lowest rates",
    };
    const search = async (q: string) => (q.startsWith("site:vrbo.com") ? [hit] : [direct, hit]);
    const result = await runLookup({ url: "https://www.vrbo.com/5232047" }, deps({ search }));
    expect(result.kind).toBe("found");
    if (result.kind === "found") expect(result.best.url).toContain("vacationsgulfcoast.com");
  });
});
