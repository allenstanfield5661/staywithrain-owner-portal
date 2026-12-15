import type { Candidate, MatchStatus, ScoredCandidate } from "./directMatch";
import type { Platform } from "./parseListingUrl";

export type VerificationMethod = "search-match" | "manual-review";

export interface VerifiedRecord {
  id: number;
  platform: Platform;
  listingRef: string;
  listingUrl: string;
  title: string;
  town: string;
  directUrl: string;
  method: VerificationMethod;
  notes: string;
  verifiedAt: string;
}

export interface ListingSummary {
  title: string;
  town?: string;
  bedrooms?: number;
}

export type LookupResponse =
  | { kind: "verified"; record: VerifiedRecord }
  | {
      kind: "found";
      status: Exclude<MatchStatus, "none">;
      platform: Platform;
      listing: ListingSummary;
      best: ScoredCandidate;
      others: ScoredCandidate[];
    }
  | { kind: "none"; platform: Platform; listing: ListingSummary; others: ScoredCandidate[] }
  | { kind: "needs-details"; platform: Platform; reference: string }
  | { kind: "outside-area"; platform: Platform; listing: ListingSummary; state?: string }
  | { kind: "search-unavailable"; platform: Platform; reference: string; listing?: ListingSummary }
  | { kind: "error"; message: string };

export interface SearchTraceEntry {
  query: string;
  results: number;
  topHosts: string[];
  error?: string;
}

export type LookupWithTrace = LookupResponse & { trace?: SearchTraceEntry[] };

export interface SearchTestResponse {
  configured: boolean;
  ok: boolean;
  results: number;
  message: string;
}

export interface StatusResponse {
  searchConfigured: boolean;
  viewerName: string;
}

export type { Candidate, ScoredCandidate };
