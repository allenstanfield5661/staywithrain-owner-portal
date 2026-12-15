export type Platform = "airbnb" | "vrbo";

export type ParsedListing =
  | { ok: true; platform: Platform; id: string; slug?: undefined }
  | { ok: true; platform: "airbnb"; id?: undefined; slug: string }
  | { ok: false; reason: ParseFailure };

export type ParseFailure =
  | "empty"
  | "invalid"
  | "short-link"
  | "unsupported-site"
  | "no-listing-id";

const AIRBNB_HOST = /(^|\.)airbnb\.[a-z.]{2,6}$/i;
const VRBO_HOST = /(^|\.)vrbo\.com$/i;
const SHORT_LINK_HOSTS = /^(abnb\.me|www\.abnb\.me|vrbo\.app\.link|[a-z0-9-]+\.app\.link)$/i;

function toUrl(input: string): URL | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export function parseListingUrl(input: string): ParsedListing {
  if (!input.trim()) return { ok: false, reason: "empty" };
  const url = toUrl(input);
  if (!url || !url.hostname.includes(".")) return { ok: false, reason: "invalid" };

  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);

  if (SHORT_LINK_HOSTS.test(host)) return { ok: false, reason: "short-link" };

  if (AIRBNB_HOST.test(host)) {
    const roomsIndex = segments.findIndex((s) => s.toLowerCase() === "rooms");
    if (roomsIndex >= 0) {
      let next = segments[roomsIndex + 1];
      if (next && next.toLowerCase() === "plus") next = segments[roomsIndex + 2];
      if (next && /^\d{5,}$/.test(next)) {
        return { ok: true, platform: "airbnb", id: next };
      }
    }
    const hIndex = segments.findIndex((s) => s.toLowerCase() === "h");
    if (hIndex >= 0 && segments[hIndex + 1]) {
      return { ok: true, platform: "airbnb", slug: segments[hIndex + 1].toLowerCase() };
    }
    return { ok: false, reason: "no-listing-id" };
  }

  if (VRBO_HOST.test(host)) {
    for (const segment of segments) {
      const match = /^p?(\d{5,})(?:ha|vb)?$/i.exec(segment);
      if (match) return { ok: true, platform: "vrbo", id: match[1] };
    }
    return { ok: false, reason: "no-listing-id" };
  }

  return { ok: false, reason: "unsupported-site" };
}

export const PARSE_FAILURE_MESSAGES: Record<ParseFailure, string> = {
  empty: "Paste an Airbnb or Vrbo listing link to get started.",
  invalid: "That does not look like a web link. Copy the full address from your browser and try again.",
  "short-link":
    "That is a shortened share link. Open it in your browser first, then copy the full address from the address bar.",
  "unsupported-site": "Right now we look up Airbnb and Vrbo links only.",
  "no-listing-id":
    "We could not find a listing number in that link. Open the listing page itself and copy its address.",
};
