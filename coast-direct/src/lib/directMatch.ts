export interface ListingFacts {
  title: string;
  town?: string;
  bedrooms?: number;
  hostName?: string;
}

export interface Candidate {
  title: string;
  url: string;
  snippet?: string;
}

export type MatchStatus = "matched" | "possible" | "none";

export interface ScoredCandidate extends Candidate {
  score: number;
  reasons: string[];
  engine?: string;
}

export interface MatchResult {
  status: MatchStatus;
  best?: ScoredCandidate;
  others: ScoredCandidate[];
}

const BLOCKED_HOSTS = [
  "airbnb.",
  "vrbo.",
  "homeaway.",
  "expedia.",
  "booking.com",
  "tripadvisor.",
  "trip.com",
  "hotels.com",
  "kayak.",
  "orbitz.",
  "travelocity.",
  "agoda.",
  "google.",
  "bing.com",
  "facebook.com",
  "instagram.com",
  "pinterest.",
  "youtube.com",
  "reddit.com",
  "yelp.com",
  "zillow.com",
  "redfin.com",
  "realtor.com",
  "mapquest.com",
  "exa.ai",
  "wikipedia.org",
  "evolve.com",
  "vacasa.com",
  "sonder.com",
  "whimstay.com",
  "furnishedfinder.com",
  "vacationhomerentals.com",
  "flipkey.",
  "hometogo.",
  "glamping",
];

/** Hostname or path fragments that suggest a host-owned booking engine. Heuristic only. */
const ENGINE_HINTS: { fragment: string; label: string }[] = [
  { fragment: "lodgify.com", label: "Lodgify" },
  { fragment: "ownerrez.com", label: "OwnerRez" },
  { fragment: "guestybookings.com", label: "Guesty" },
  { fragment: "hospitable.com", label: "Hospitable" },
  { fragment: "hostaway.com", label: "Hostaway" },
  { fragment: "hostfully.com", label: "Hostfully" },
  { fragment: "thebookingportal.com", label: "Booking Portal" },
  { fragment: "streamlinevrs.com", label: "Streamline" },
  { fragment: "trackhs.com", label: "Track" },
  { fragment: "escapia", label: "Escapia" },
  { fragment: "rentalsunited", label: "Rentals United" },
  { fragment: "/property-details/", label: "Booking engine page" },
  { fragment: "/book-direct", label: "Book-direct page" },
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "near", "close", "from", "your", "our", "you", "are", "has", "all", "this", "that",
  "home", "house", "condo", "cottage", "rental", "rentals", "vacation", "stay", "stays", "bedroom", "bedrooms",
  "bath", "baths", "beach", "private", "perfect", "location", "heart", "downtown", "coastal", "gulf", "coast",
  "mississippi", "ms", "entire", "guest", "guests", "sleeps", "pool", "views", "view", "book", "direct",
]);

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function isPlatformOrAggregator(url: string): boolean {
  const host = hostOf(url);
  if (!host) return true;
  return BLOCKED_HOSTS.some((blocked) => host.includes(blocked));
}

export function detectEngine(url: string): string | undefined {
  const lower = url.toLowerCase();
  return ENGINE_HINTS.find((hint) => lower.includes(hint.fragment))?.label;
}

export function distinctiveTokens(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/['\u2019]s\b/g, "")
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d{1,2}(br|ba)?$/.test(t)),
    ),
  );
}

function pathDepth(url: string): number {
  try {
    return new URL(url).pathname.split("/").filter(Boolean).length;
  } catch {
    return 0;
  }
}

export function scoreCandidate(listing: ListingFacts, candidate: Candidate): ScoredCandidate {
  const reasons: string[] = [];
  let score = 0;
  const haystack = `${candidate.title} ${candidate.snippet ?? ""} ${candidate.url}`.toLowerCase();

  const tokens = distinctiveTokens(listing.title);
  const hits = tokens.filter((t) => haystack.includes(t));
  if (tokens.length > 0) {
    const ratio = hits.length / tokens.length;
    const points = Math.round(ratio * 55);
    if (points > 0) {
      score += points;
      reasons.push(`Title words match (${hits.slice(0, 4).join(", ")})`);
    }
  }

  const titleLower = listing.title.toLowerCase();
  const phrase = titleLower.split(/[|\-\u2013\u2014!]/)[0].trim();
  if (phrase.length >= 6 && haystack.includes(phrase)) {
    score += 20;
    reasons.push("Listing name appears as written");
  }

  if (listing.town && haystack.includes(listing.town.toLowerCase())) {
    score += 10;
    reasons.push(`Mentions ${listing.town}`);
  }

  if (listing.bedrooms) {
    const bedroomPattern = new RegExp(`\\b${listing.bedrooms}\\s*(br|bd|bed|bedroom)`, "i");
    if (bedroomPattern.test(haystack)) {
      score += 5;
      reasons.push(`${listing.bedrooms} bedrooms`);
    }
  }

  const engine = detectEngine(candidate.url);
  if (engine) {
    score += 10;
    reasons.push(`Looks like a booking page (${engine})`);
  }

  if (/book direct|direct booking|best rate|lowest rate/i.test(haystack)) {
    score += 5;
    reasons.push("Book-direct language");
  }

  if (pathDepth(candidate.url) >= 2) {
    score += 5;
    reasons.push("Property-level page, not a home page");
  }

  return { ...candidate, score: Math.min(100, score), reasons, engine };
}

export const MATCHED_THRESHOLD = 70;
export const POSSIBLE_THRESHOLD = 45;

export function classifyCandidates(listing: ListingFacts, candidates: Candidate[]): MatchResult {
  const seen = new Set<string>();
  const scored = candidates
    .filter((c) => !isPlatformOrAggregator(c.url))
    .filter((c) => {
      if (seen.has(c.url)) return false;
      seen.add(c.url);
      return true;
    })
    .map((c) => scoreCandidate(listing, c))
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score < POSSIBLE_THRESHOLD) return { status: "none", others: scored.slice(0, 3) };
  return {
    status: best.score >= MATCHED_THRESHOLD ? "matched" : "possible",
    best,
    others: scored.slice(1, 4),
  };
}
