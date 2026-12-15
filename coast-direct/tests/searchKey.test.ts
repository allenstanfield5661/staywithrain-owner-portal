import { describe, expect, it } from "vitest";
import { cleanKey } from "../server/search";

describe("cleanKey", () => {
  it("leaves a clean key alone", () => {
    expect(cleanKey("abc123def456", "SERPER_API_KEY")).toBe("abc123def456");
  });

  it("removes spaces, line breaks and quotes", () => {
    expect(cleanKey('  "abc123def456"\n', "SERPER_API_KEY")).toBe("abc123def456");
    expect(cleanKey("abc123 def456\r\n", "SERPER_API_KEY")).toBe("abc123def456");
    expect(cleanKey("\u201cabc123def456\u201d", "SERPER_API_KEY")).toBe("abc123def456");
  });

  it("removes a pasted name prefix or Bearer", () => {
    expect(cleanKey("SERPER_API_KEY=abc123def456", "SERPER_API_KEY")).toBe("abc123def456");
    expect(cleanKey("export SERPER_API_KEY = 'abc123def456'", "SERPER_API_KEY")).toBe("abc123def456");
    expect(cleanKey("Bearer abc123def456", "SERPER_API_KEY")).toBe("abc123def456");
  });

  it("returns an empty string for nothing", () => {
    expect(cleanKey(undefined, "SERPER_API_KEY")).toBe("");
    expect(cleanKey("   ", "SERPER_API_KEY")).toBe("");
  });
});
