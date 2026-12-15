import { PROPERTIES, type Property } from "../data/listings";
import { parseListingUrl, type ParseFailure, type Platform } from "./parseListingUrl";

export type LookupResult =
  | { kind: "verified"; property: Property; platform: Platform }
  | { kind: "pending"; property: Property; platform: Platform }
  | { kind: "not-found"; platform: Platform; reference: string }
  | { kind: "error"; reason: ParseFailure };

export function lookupListing(input: string, properties: Property[] = PROPERTIES): LookupResult {
  const parsed = parseListingUrl(input);
  if (!parsed.ok) return { kind: "error", reason: parsed.reason };

  const match = properties.find((property) => {
    if (parsed.id !== undefined) {
      return property[parsed.platform]?.id === parsed.id;
    }
    return property.airbnb?.slug === parsed.slug;
  });

  if (!match) {
    return {
      kind: "not-found",
      platform: parsed.platform,
      reference: parsed.id ?? parsed.slug,
    };
  }

  const hasDirect = match.verification.status === "verified" && Boolean(match.direct);
  return hasDirect
    ? { kind: "verified", property: match, platform: parsed.platform }
    : { kind: "pending", property: match, platform: parsed.platform };
}

export function platformLabel(platform: Platform): string {
  return platform === "airbnb" ? "Airbnb" : "Vrbo";
}

// Demo only: this value is derivable from the listing link, so it proves nothing.
// A real launch must issue random, single-use codes from a server and store them.
export function verificationCode(reference: string): string {
  let hash = 5381;
  for (let i = 0; i < reference.length; i += 1) {
    hash = ((hash << 5) + hash + reference.charCodeAt(i)) >>> 0;
  }
  return `COAST-${hash.toString(36).toUpperCase().padStart(6, "0").slice(0, 6)}`;
}
