import { describe, expect, it } from "vitest";
import { parseListingUrl } from "../src/lib/parseListingUrl";
import { prospectsFromCsv } from "../src/lib/prospects";
import { safeHttpUrl } from "../src/lib/url";

describe("safeHttpUrl", () => {
  it("allows http and https only", () => {
    expect(safeHttpUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(safeHttpUrl("http://example.com")).toBe("http://example.com/");
    expect(safeHttpUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeHttpUrl("data:text/html,hi")).toBeUndefined();
    expect(safeHttpUrl("example.com")).toBeUndefined();
    expect(safeHttpUrl("")).toBeUndefined();
    expect(safeHttpUrl(undefined)).toBeUndefined();
  });

  it("is applied to imported CSV links", () => {
    const rows = prospectsFromCsv("url,title,direct_url\njavascript://airbnb.com/rooms/123456,Home,javascript:alert(1)\n");
    expect(rows[0].url).toBe("");
    expect(rows[0].directUrl).toBeUndefined();
  });

  it("parseListingUrl refuses non-web schemes", () => {
    expect(parseListingUrl("javascript://airbnb.com/rooms/123456")).toEqual({ ok: false, reason: "invalid" });
    expect(parseListingUrl("ftp://www.airbnb.com/rooms/123456")).toEqual({ ok: false, reason: "invalid" });
  });
});
