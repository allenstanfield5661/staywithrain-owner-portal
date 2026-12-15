import { classifyCandidates, type Candidate } from "../src/lib/directMatch";
import { findDirect, type SearchFn } from "../src/lib/finder";
import type { ListingSummary, LookupResponse, VerifiedRecord } from "../src/lib/apiTypes";
import { parseListingUrl, PARSE_FAILURE_MESSAGES, type Platform } from "../src/lib/parseListingUrl";
import { parsePlatformTitle } from "../src/lib/platformTitle";

export interface LookupInput {
  url: string;
  title?: string;
  town?: string;
}

export interface LookupDeps {
  findVerified(platform: Platform, ref: string): Promise<VerifiedRecord | undefined>;
  search: SearchFn | null;
}

function refMatches(platform: Platform, ref: string, url: string): boolean {
  const lower = url.toLowerCase();
  if (platform === "airbnb") {
    return /^\d+$/.test(ref) ? lower.includes(`/rooms/${ref}`) : lower.includes(`/h/${ref}`);
  }
  return new RegExp(`vrbo\\.com/(?:[a-z-]+/[a-z-]+/)?p?${ref}(?:ha|vb)?(?:[/?#]|$)`).test(lower);
}

function resolveQueries(platform: Platform, ref: string): string[] {
  if (platform === "airbnb") {
    return /^\d+$/.test(ref)
      ? [`site:airbnb.com/rooms/${ref}`, `airbnb.com/rooms/${ref}`, `"airbnb.com/rooms/${ref}"`]
      : [`site:airbnb.com/h/${ref}`, `airbnb.com/h/${ref}`];
  }
  return [`site:vrbo.com/${ref}`, `vrbo.com/${ref}`];
}

/** Looks the listing up in search results only. It never requests the Airbnb or Vrbo page itself. */
export async function resolveListing(
  platform: Platform,
  ref: string,
  search: SearchFn,
): Promise<{ listing: ListingSummary; state?: string } | undefined> {
  let hit: Candidate | undefined;
  for (const query of resolveQueries(platform, ref)) {
    const results: Candidate[] = await search(query).catch(() => []);
    hit = results.find((r) => refMatches(platform, ref, r.url));
    if (hit) break;
  }
  if (!hit) return undefined;
  const facts = parsePlatformTitle(platform, hit.title, hit.snippet);
  if (!facts) return undefined;
  return { listing: { title: facts.title, town: facts.town, bedrooms: facts.bedrooms }, state: facts.state };
}

export async function runLookup(input: LookupInput, deps: LookupDeps): Promise<LookupResponse> {
  const parsed = parseListingUrl(input.url);
  if (!parsed.ok) return { kind: "error", message: PARSE_FAILURE_MESSAGES[parsed.reason] };

  const platform = parsed.platform;
  const ref = parsed.id ?? parsed.slug;

  const existing = await deps.findVerified(platform, ref);
  if (existing) return { kind: "verified", record: existing };

  const typedTitle = input.title?.trim();
  if (!deps.search) {
    return {
      kind: "search-unavailable",
      platform,
      reference: ref,
      listing: typedTitle ? { title: typedTitle, town: input.town?.trim() || undefined } : undefined,
    };
  }

  let listing: ListingSummary | undefined;
  let state: string | undefined;
  if (typedTitle) {
    listing = { title: typedTitle, town: input.town?.trim() || undefined };
  } else {
    const resolved = await resolveListing(platform, ref, deps.search);
    listing = resolved?.listing;
    state = resolved?.state;
  }
  if (!listing) return { kind: "needs-details", platform, reference: ref };

  if (state && !/^(mississippi|ms)$/i.test(state)) {
    return { kind: "outside-area", platform, listing, state };
  }

  const facts = { title: listing.title, town: listing.town, bedrooms: listing.bedrooms };
  const result = await findDirect(facts, deps.search);

  if (result.status === "none" || !result.best) {
    return { kind: "none", platform, listing, others: result.others };
  }
  return { kind: "found", status: result.status, platform, listing, best: result.best, others: result.others };
}

export { classifyCandidates };
