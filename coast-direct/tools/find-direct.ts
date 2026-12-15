/**
 * Batch finder: reads a CSV of listings, searches the open web for each home's direct booking page,
 * and writes the same rows with a status and best match.
 *
 *   BRAVE_API_KEY=...  npx tsx tools/find-direct.ts listings.csv --out results.csv
 *   SERPER_API_KEY=... npx tsx tools/find-direct.ts listings.csv --out results.csv
 *
 * It only calls a search API. It never requests Airbnb or Vrbo pages. Listing details (title, town,
 * bedrooms) come from your CSV, copied from pages you opened yourself.
 */
import { readFileSync, writeFileSync } from "node:fs";
import type { Candidate } from "../src/lib/directMatch";
import { findDirect, type SearchFn } from "../src/lib/finder";
import { DEFAULT_SETTINGS, prospectsFromCsv, prospectsToCsv } from "../src/lib/prospects";

function makeSearch(): SearchFn {
  const brave = process.env.BRAVE_API_KEY;
  const serper = process.env.SERPER_API_KEY;

  if (brave) {
    return async (query) => {
      const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10&country=us`;
      const res = await fetch(url, { headers: { Accept: "application/json", "X-Subscription-Token": brave } });
      if (!res.ok) throw new Error(`Brave search failed: ${res.status}`);
      const json = (await res.json()) as { web?: { results?: { title: string; url: string; description?: string }[] } };
      return (json.web?.results ?? []).map<Candidate>((r) => ({ title: r.title, url: r.url, snippet: r.description }));
    };
  }

  if (serper) {
    return async (query) => {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-KEY": serper },
        body: JSON.stringify({ q: query, num: 10, gl: "us" }),
      });
      if (!res.ok) throw new Error(`Serper search failed: ${res.status}`);
      const json = (await res.json()) as { organic?: { title: string; link: string; snippet?: string }[] };
      return (json.organic ?? []).map<Candidate>((r) => ({ title: r.title, url: r.link, snippet: r.snippet }));
    };
  }

  throw new Error("Set BRAVE_API_KEY or SERPER_API_KEY to choose a search provider.");
}

async function main() {
  const [input, ...rest] = process.argv.slice(2);
  if (!input) throw new Error("Usage: tsx tools/find-direct.ts listings.csv [--out results.csv]");
  const outIndex = rest.indexOf("--out");
  const out = outIndex >= 0 ? rest[outIndex + 1] : "results.csv";

  const search = makeSearch();
  const prospects = prospectsFromCsv(readFileSync(input, "utf8"));
  console.log(`Checking ${prospects.length} listings...`);

  for (const prospect of prospects) {
    if (prospect.status !== "unchecked") continue;
    const result = await findDirect(
      { title: prospect.title, town: prospect.town, bedrooms: prospect.bedrooms, hostName: prospect.hostName },
      search,
    );
    prospect.status = result.status;
    if (result.best) {
      prospect.directUrl = result.best.url;
      prospect.notes = [prospect.notes, `score ${result.best.score}: ${result.best.reasons.join("; ")}`]
        .filter(Boolean)
        .join(" | ");
    }
    console.log(`${result.status.padEnd(8)} ${prospect.title}`);
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }

  writeFileSync(out, prospectsToCsv(prospects, DEFAULT_SETTINGS));
  const counts = prospects.reduce<Record<string, number>>((acc, p) => ({ ...acc, [p.status]: (acc[p.status] ?? 0) + 1 }), {});
  console.log(`Wrote ${out}`, counts);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
