import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

type Store = typeof import("../server/store");
type Budget = typeof import("../server/budget");

let store: Store;
let budget: Budget;

beforeAll(async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DATABASE_URL", "");
  store = await import("../server/store");
  budget = await import("../server/budget");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const base = {
  platform: "airbnb" as const,
  listingRef: "111111111",
  listingUrl: "https://www.airbnb.com/rooms/111111111",
  title: "Test Home",
  town: "Biloxi",
  directUrl: "https://example.com/book/test-home",
  method: "manual-review" as const,
  notes: "",
};

describe("verified listing ownership", () => {
  it("lets the creator update and delete a record", async () => {
    const created = await store.saveVerified({ ...base, verifiedBy: "viewer-a" });
    expect(created?.directUrl).toBe(base.directUrl);

    const updated = await store.saveVerified({ ...base, directUrl: "https://example.com/new", verifiedBy: "viewer-a" });
    expect(updated?.directUrl).toBe("https://example.com/new");
    expect(updated?.id).toBe(created?.id);

    expect(await store.removeVerified(created!.id, "viewer-a")).toBe(true);
  });

  it("stops another viewer from overwriting or deleting someone else's record", async () => {
    const created = await store.saveVerified({ ...base, listingRef: "222222222", verifiedBy: "viewer-a" });
    expect(created).toBeDefined();

    const overwrite = await store.saveVerified({
      ...base,
      listingRef: "222222222",
      directUrl: "https://evil.example/fake",
      verifiedBy: "viewer-b",
    });
    expect(overwrite).toBeUndefined();
    expect(await store.removeVerified(created!.id, "viewer-b")).toBe(false);

    const still = await store.findVerified("airbnb", "222222222");
    expect(still?.directUrl).toBe(base.directUrl);
  });
});

describe("daily search budget", () => {
  it("allows queries up to the per-viewer limit, then refuses", async () => {
    for (let i = 0; i < budget.DAILY_QUERIES_PER_VIEWER; i += 1) {
      await budget.spendSearchQuery("budget-viewer");
    }
    await expect(budget.spendSearchQuery("budget-viewer")).rejects.toBeInstanceOf(budget.BudgetExhausted);
  });

  it("flags exhaustion on the wrapped search without calling the provider", async () => {
    const provider = vi.fn(async (_query: string) => [] as unknown[]);
    const wrapped = budget.withBudget(provider, "budget-viewer");
    await expect(wrapped.search("anything")).rejects.toBeInstanceOf(budget.BudgetExhausted);
    expect(wrapped.exhausted()).toBe(true);
    expect(provider).not.toHaveBeenCalled();
  });
});
