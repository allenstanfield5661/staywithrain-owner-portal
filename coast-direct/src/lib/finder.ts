import { classifyCandidates, type Candidate, type ListingFacts, type MatchResult } from "./directMatch";

export type SearchFn = (query: string) => Promise<Candidate[]>;

export function buildQueries(listing: ListingFacts): string[] {
  const town = listing.town ?? "";
  const cleanTitle = listing.title
    .replace(/\s*[-\u2013]\s*(houses?|condominiums?|apartments?) for rent.*$/i, "")
    .replace(/\s*[-|]\s*(airbnb|vrbo).*$/i, "")
    .trim();
  const queries = [
    `"${cleanTitle}" ${town} book direct`.trim(),
    `${cleanTitle} ${town} vacation rental`.trim(),
  ];
  return Array.from(new Set(queries));
}

export async function findDirect(listing: ListingFacts, search: SearchFn): Promise<MatchResult> {
  const candidates: Candidate[] = [];
  for (const query of buildQueries(listing)) {
    try {
      candidates.push(...(await search(query)));
    } catch {
      // A failed query should not abort the row; the other query may still return results.
    }
    const interim = classifyCandidates(listing, candidates);
    if (interim.status === "matched") return interim;
  }
  return classifyCandidates(listing, candidates);
}
