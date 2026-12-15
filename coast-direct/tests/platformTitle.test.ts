import { describe, expect, it } from "vitest";
import { parsePlatformTitle } from "../src/lib/platformTitle";

describe("parsePlatformTitle", () => {
  it("reads an Airbnb result title", () => {
    expect(
      parsePlatformTitle(
        "airbnb",
        "Bonito Breeze | Private 3BR Coastal Oasis | Pool - Houses for Rent in Ocean Springs, Mississippi, United States - Airbnb",
        "Entire home in Ocean Springs. 7 guests, 3 bedrooms, 2 baths",
      ),
    ).toEqual({
      title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool",
      town: "Ocean Springs",
      state: "Mississippi",
      bedrooms: 3,
    });
  });

  it("reads a condominium Airbnb title", () => {
    const facts = parsePlatformTitle(
      "airbnb",
      "Sea Breeze 310 | Condo Directly on the Beach! - Condominiums for Rent in Biloxi, Mississippi, United States - Airbnb",
    );
    expect(facts).toMatchObject({ title: "Sea Breeze 310 | Condo Directly on the Beach!", town: "Biloxi", state: "Mississippi" });
  });

  it("flags a listing in another state", () => {
    expect(
      parsePlatformTitle("airbnb", "Lake Cabin - Cabins for Rent in Gatlinburg, Tennessee, United States - Airbnb")?.state,
    ).toBe("Tennessee");
  });

  it("reads a Vrbo result title with the town after the last dash", () => {
    expect(
      parsePlatformTitle("vrbo", "3BR/2BA w/GOLF CART!! Close to Beach - Southern Exposure - Ocean Springs | Vrbo"),
    ).toMatchObject({ title: "3BR/2BA w/GOLF CART!! Close to Beach - Southern Exposure", town: "Ocean Springs" });
  });

  it("returns undefined for an empty title and keeps the title when the format is unknown", () => {
    expect(parsePlatformTitle("airbnb", "   ")).toBeUndefined();
    expect(parsePlatformTitle("vrbo", "Just a name")).toMatchObject({ title: "Just a name", town: undefined });
  });
});
