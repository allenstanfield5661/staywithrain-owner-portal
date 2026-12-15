import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

type Handler = (request: Request) => Promise<Response>;
let lookup: Handler;
let searchTest: Handler;

interface Organic {
  title: string;
  link: string;
  snippet?: string;
}

function serper(answer: (query: string) => Organic[] | number) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string; headers: Record<string, string> }) => {
      const { q } = JSON.parse(init.body) as { q: string };
      calls.push(q);
      expect(init.headers["X-API-KEY"]).toBe("test-key");
      const result = answer(q);
      if (typeof result === "number") {
        return new Response(JSON.stringify({ message: "Unauthorized.", statusCode: result }), { status: result });
      }
      return new Response(JSON.stringify({ organic: result }), { status: 200, headers: { "content-type": "application/json" } });
    }),
  );
  return calls;
}

function post(path: string, body: unknown): Request {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SERPER_API_KEY", "test-key");
  lookup = (await import("../api/lookup")).POST as Handler;
  searchTest = (await import("../api/search-test")).POST as Handler;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const platformHit: Organic = {
  title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool - Houses for Rent in Ocean Springs, Mississippi, United States - Airbnb",
  link: "https://www.airbnb.com/rooms/1409670421964287468",
  snippet: "3 bedrooms",
};
const directHit: Organic = {
  title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool | MCH Properties, LLC",
  link: "https://book.mchpropertiesgroup.com/property-details/9b62/bonito-breeze-private-3br-coastal-oasis-pool",
  snippet: "7 guests 3 bedrooms Ocean Springs, MS",
};

describe("POST /api/lookup with a search provider", () => {
  it("finds the direct page and reports how it searched", async () => {
    const calls = serper((q) => (q.startsWith("site:airbnb.com") ? [platformHit] : [directHit, platformHit]));
    const res = await lookup(post("/api/lookup", { url: "https://www.airbnb.com/rooms/1409670421964287468" }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.kind).toBe("found");
    expect(body.best.url).toContain("mchpropertiesgroup.com");
    expect(body.trace.length).toBe(calls.length);
    expect(body.trace[0]).toMatchObject({ query: "site:airbnb.com/rooms/1409670421964287468", results: 1 });
  });

  it("tries other query forms before giving up on reading the listing", async () => {
    const calls = serper(() => []);
    const res = await lookup(post("/api/lookup", { url: "https://www.airbnb.com/rooms/123456789" }));
    const body = await res.json();
    expect(body.kind).toBe("needs-details");
    expect(calls).toEqual([
      "site:airbnb.com/rooms/123456789",
      "airbnb.com/rooms/123456789",
      '"airbnb.com/rooms/123456789"',
    ]);
    expect(body.trace).toHaveLength(3);
  });

  it("says so plainly when the search service rejects every request", async () => {
    serper(() => 403);
    const res = await lookup(post("/api/lookup", { url: "https://www.airbnb.com/rooms/987654321" }));
    const body = await res.json();
    expect(res.status).toBe(502);
    expect(body.kind).toBe("error");
    expect(body.message).toMatch(/search service did not accept/i);
    expect(body.message).toMatch(/403/);
    expect(body.message).toMatch(/Unauthorized/);
    expect(JSON.stringify(body)).not.toContain("test-key");
  });
});

describe("POST /api/search-test", () => {
  it("reports a working search", async () => {
    serper(() => [platformHit, directHit]);
    const body = await (await searchTest(post("/api/search-test", {}))).json();
    expect(body).toMatchObject({ configured: true, ok: true, results: 2 });
  });

  it("reports a refused key without echoing it", async () => {
    serper(() => 401);
    const res = await searchTest(post("/api/search-test", {}));
    const body = await res.json();
    expect(res.status).toBe(502);
    expect(body.ok).toBe(false);
    expect(body.message).toMatch(/refused/);
    expect(JSON.stringify(body)).not.toContain("test-key");
  });
});
