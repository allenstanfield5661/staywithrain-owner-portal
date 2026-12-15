import { describe, expect, it } from "vitest";
import {
  classifyCandidates,
  detectEngine,
  distinctiveTokens,
  isPlatformOrAggregator,
  type Candidate,
} from "../src/lib/directMatch";
import { buildQueries, findDirect } from "../src/lib/finder";

const bonito = {
  title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool",
  town: "Ocean Springs",
  bedrooms: 3,
};

const bonitoResults: Candidate[] = [
  {
    title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool | MCH Properties, LLC",
    url: "https://book.mchpropertiesgroup.com/property-details/9b62481a/bonito-breeze-private-3br-coastal-oasis-pool?src=ggl",
    snippet: "7 guests 3 bedrooms 2 bathrooms Ocean Springs, MS Gulf Hills private pool",
  },
  { title: "Bonito Breeze - Airbnb", url: "https://www.airbnb.com/rooms/1409670421964287468" },
  { title: "Bonito Breeze - Vrbo", url: "https://www.vrbo.com/4573359" },
  { title: "Private pool getaway - Expedia", url: "https://www.expedia.com/Ocean-Springs-Hotels-A-Private-Pool.h115920767.Hotel-Information" },
];

const southernExposure = {
  title: "3BR/2BA w/GOLF CART! Near beach! Southern Exposure",
  town: "Ocean Springs",
  bedrooms: 3,
};

const southernExposureResults: Candidate[] = [
  { title: "Southern Exposure - Airbnb", url: "https://www.airbnb.com/rooms/52455416" },
  { title: "Southern Exposure - Ocean Springs | Vrbo", url: "https://www.vrbo.com/2467794" },
  { title: "Southern Exposure Reviews - Expedia", url: "https://www.expedia.com/Ocean-Springs-Hotels-Southern-Exposure.h71126677.Hotel-Information" },
  { title: "3Br/2BA w/Golf Cart!! Southern Exposure", url: "https://us.trip.com/hotels/ocean-springs-hotel-detail-128742971/southern-exposure/" },
];

describe("platform filtering", () => {
  it("excludes OTAs and aggregators but not host sites", () => {
    expect(isPlatformOrAggregator("https://www.airbnb.com/rooms/1")).toBe(true);
    expect(isPlatformOrAggregator("https://us.trip.com/hotels/x")).toBe(true);
    expect(isPlatformOrAggregator("https://www.expedia.com/x")).toBe(true);
    expect(isPlatformOrAggregator("https://book.mchpropertiesgroup.com/")).toBe(false);
    expect(isPlatformOrAggregator("not a url")).toBe(true);
  });

  it("recognizes common booking engine patterns", () => {
    expect(detectEngine("https://example.lodgify.com/en/house")).toBe("Lodgify");
    expect(detectEngine("https://book.example.com/property-details/abc")).toBe("Booking engine page");
    expect(detectEngine("https://example.com/about")).toBeUndefined();
  });
});

describe("distinctiveTokens", () => {
  it("keeps names and unit numbers, drops generic words", () => {
    expect(distinctiveTokens("Sea Breeze 310 | Condo Directly on the Beach!")).toEqual(
      expect.arrayContaining(["sea", "breeze", "310", "directly"]),
    );
    expect(distinctiveTokens("3BR/2BA Close to beach")).not.toContain("3br");
  });
});

describe("classifyCandidates", () => {
  it("matches a host-owned booking page and ignores the platforms", () => {
    const result = classifyCandidates(bonito, bonitoResults);
    expect(result.status).toBe("matched");
    expect(result.best?.url).toContain("mchpropertiesgroup.com");
    expect(result.best?.reasons.join(" ")).toMatch(/booking page/i);
  });

  it("returns none when only platforms and aggregators appear", () => {
    const result = classifyCandidates(southernExposure, southernExposureResults);
    expect(result.status).toBe("none");
    expect(result.best).toBeUndefined();
  });

  it("does not match an unrelated direct site for a different home", () => {
    const unrelated: Candidate[] = [
      { title: "Seaside Bungalow | Gulfport", url: "https://example-rentals.com/gulfport/seaside-bungalow", snippet: "2 bedroom bungalow" },
    ];
    expect(classifyCandidates(southernExposure, unrelated).status).toBe("none");
  });

  it("de-duplicates repeated URLs", () => {
    const dup = [bonitoResults[0], bonitoResults[0]];
    const result = classifyCandidates(bonito, dup);
    expect(result.others).toHaveLength(0);
  });
});

describe("findDirect", () => {
  it("stops after the first query when it finds a confident match", async () => {
    const queries: string[] = [];
    const result = await findDirect(bonito, async (q) => {
      queries.push(q);
      return bonitoResults;
    });
    expect(result.status).toBe("matched");
    expect(queries).toHaveLength(1);
  });

  it("tries every query and returns none when nothing matches", async () => {
    const queries: string[] = [];
    const result = await findDirect(southernExposure, async (q) => {
      queries.push(q);
      return southernExposureResults;
    });
    expect(result.status).toBe("none");
    expect(queries.length).toBeGreaterThan(1);
  });

  it("survives a failing query", async () => {
    let calls = 0;
    const result = await findDirect(bonito, async () => {
      calls += 1;
      if (calls === 1) throw new Error("rate limited");
      return bonitoResults;
    });
    expect(result.status).toBe("matched");
  });

  it("builds quoted and plain queries with the town", () => {
    const queries = buildQueries({ title: "Sea Breeze 310 - Condominiums for Rent in Biloxi - Airbnb", town: "Biloxi" });
    expect(queries[0]).toBe('"Sea Breeze 310" Biloxi book direct');
    expect(queries.every((q) => !/airbnb/i.test(q))).toBe(true);
  });
});
