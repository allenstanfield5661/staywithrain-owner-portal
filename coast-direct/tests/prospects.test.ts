import { describe, expect, it } from "vitest";
import { PILOT_PROSPECTS } from "../src/data/pilot";
import {
  DEFAULT_SETTINGS,
  estimateLead,
  groupByHost,
  leadPriority,
  parseCsv,
  pitchText,
  prospectsFromCsv,
  prospectsToCsv,
  type Prospect,
} from "../src/lib/prospects";

const base: Prospect = { id: "a", url: "u", title: "Home", town: "Biloxi", status: "none", nightlyRate: 200 };

describe("estimateLead", () => {
  it("uses the default rate when the listing has none", () => {
    expect(estimateLead({ ...base, nightlyRate: undefined }, DEFAULT_SETTINGS).nightlyRate).toBe(DEFAULT_SETTINGS.defaultNightlyRate);
  });

  it("computes platform fees and the moved-direct saving", () => {
    const settings = { ...DEFAULT_SETTINGS, occupancyPercent: 50, nightsPerStay: 2, shareMovedDirectPercent: 50, engineCostPerDoorPerYear: 100 };
    const e = estimateLead(base, settings);
    expect(e.bookingsPerYear).toBeCloseTo(91.25);
    expect(e.bookingsMovedDirect).toBeCloseTo(45.625);
    expect(e.platformFeesPerYear).toBeCloseTo(91.25 * 400 * 0.155);
    expect(e.annualCosts).toBe(125);
    expect(e.annualNet).toBeCloseTo(e.annualSaving - 125);
  });

  it("ranks a pricier home as a bigger lead", () => {
    expect(leadPriority({ ...base, nightlyRate: 400 }, DEFAULT_SETTINGS)).toBeGreaterThan(leadPriority(base, DEFAULT_SETTINGS));
  });
});

describe("csv", () => {
  it("parses quoted fields and column aliases", () => {
    const text = 'link,name,city,rate\n"https://x.test/1","Cozy, Quiet Cottage",Biloxi,180\n';
    const rows = prospectsFromCsv(text);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ url: "https://x.test/1", title: "Cozy, Quiet Cottage", town: "Biloxi", nightlyRate: 180, status: "unchecked" });
  });

  it("round-trips through export", () => {
    const csv = prospectsToCsv([{ ...base, notes: 'has "quotes", and commas' }], DEFAULT_SETTINGS);
    const back = prospectsFromCsv(csv);
    expect(back[0].notes).toBe('has "quotes", and commas');
    expect(parseCsv(csv)[0]).toContain("est_annual_net");
  });

  it("ignores blank rows and rows with no url or title", () => {
    expect(prospectsFromCsv("url,title\n\n,\n")).toHaveLength(0);
  });
});

describe("grouping and pitch", () => {
  it("groups listings by host name case-insensitively", () => {
    const groups = groupByHost([
      { ...base, id: "1", hostName: "Coast Co" },
      { ...base, id: "2", hostName: "coast co " },
      { ...base, id: "3" },
    ]);
    expect(groups.get("coast co")).toHaveLength(2);
    expect(groups.size).toBe(1);
  });

  it("groups by an explicit group label ahead of host name", () => {
    const groups = groupByHost([
      { ...base, id: "1", hostName: "Aaron", groupName: "Cluster A" },
      { ...base, id: "2", hostName: "Margaret", groupName: "cluster a" },
    ]);
    expect(groups.get("cluster a")).toHaveLength(2);
  });

  it("never uses the group label as the greeting name", () => {
    const text = pitchText({ ...base, groupName: "Possible same operator" }, DEFAULT_SETTINGS, 2);
    expect(text.startsWith("Hi,")).toBe(true);
  });

  it("writes an honest pitch with estimates", () => {
    const text = pitchText(base, DEFAULT_SETTINGS, 3);
    expect(text).toMatch(/estimate/i);
    expect(text).toMatch(/If you run 3 homes/);
    expect(text).not.toMatch(/guarantee/i);
  });
});

describe("pilot data", () => {
  it("has unique ids and a direct url for every matched row", () => {
    const ids = PILOT_PROSPECTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PILOT_PROSPECTS) if (p.status === "matched") expect(p.directUrl).toBeTruthy();
  });
});
