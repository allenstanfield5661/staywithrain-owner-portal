import { describe, expect, it } from "vitest";
import { parseListingUrl } from "../src/lib/parseListingUrl";

describe("parseListingUrl", () => {
  it("reads an Airbnb rooms link with tracking parameters", () => {
    expect(parseListingUrl("https://www.airbnb.com/rooms/12345678?adults=2&check_in=2027-03-01")).toEqual({
      ok: true,
      platform: "airbnb",
      id: "12345678",
    });
  });

  it("accepts links without a protocol and with country domains", () => {
    expect(parseListingUrl("airbnb.co.uk/rooms/12345678")).toMatchObject({ ok: true, platform: "airbnb", id: "12345678" });
    expect(parseListingUrl("  www.airbnb.com/rooms/plus/12345678 ")).toMatchObject({ ok: true, id: "12345678" });
  });

  it("reads Airbnb /h/ slug links", () => {
    expect(parseListingUrl("https://www.airbnb.com/h/Sample-Bayou-Breezes")).toEqual({
      ok: true,
      platform: "airbnb",
      slug: "sample-bayou-breezes",
    });
  });

  it("reads Vrbo links in common shapes", () => {
    expect(parseListingUrl("https://www.vrbo.com/9000001")).toMatchObject({ platform: "vrbo", id: "9000001" });
    expect(parseListingUrl("https://www.vrbo.com/9000001ha?adults=2")).toMatchObject({ platform: "vrbo", id: "9000001" });
    expect(parseListingUrl("https://www.vrbo.com/en-us/cottage-rental/p9000001")).toMatchObject({ platform: "vrbo", id: "9000001" });
  });

  it("asks for the full link when given a short share link", () => {
    expect(parseListingUrl("https://abnb.me/abc123")).toEqual({ ok: false, reason: "short-link" });
  });

  it("rejects empty, malformed, unsupported and id-less input", () => {
    expect(parseListingUrl("")).toEqual({ ok: false, reason: "empty" });
    expect(parseListingUrl("not a link")).toEqual({ ok: false, reason: "invalid" });
    expect(parseListingUrl("https://www.example.com/rooms/12345678")).toEqual({ ok: false, reason: "unsupported-site" });
    expect(parseListingUrl("https://www.airbnb.com/s/Biloxi")).toEqual({ ok: false, reason: "no-listing-id" });
    expect(parseListingUrl("https://www.vrbo.com/search")).toEqual({ ok: false, reason: "no-listing-id" });
  });

  it("does not treat a host that merely contains airbnb as Airbnb", () => {
    expect(parseListingUrl("https://notairbnb.com/rooms/12345678")).toEqual({ ok: false, reason: "unsupported-site" });
  });
});
