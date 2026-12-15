import type { Platform } from "./parseListingUrl";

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
