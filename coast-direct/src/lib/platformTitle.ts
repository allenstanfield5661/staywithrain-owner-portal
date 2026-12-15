import type { Platform } from "./parseListingUrl";

export interface ListingFactsFromTitle {
  title: string;
  town?: string;
  state?: string;
  bedrooms?: number;
}

/**
 * Reads a search-result title such as
 *   "Bonito Breeze | Private 3BR - Houses for Rent in Ocean Springs, Mississippi, United States - Airbnb"
 *   "Sea Breeze 310 | Condo Directly on the Beach! - Biloxi | Vrbo"
 * into the listing name and place. Never fetches anything.
 */
export function parsePlatformTitle(platform: Platform, rawTitle: string, snippet = ""): ListingFactsFromTitle | undefined {
  let text = rawTitle.replace(/\s+/g, " ").trim();
  if (!text) return undefined;

  text = text.replace(/\s*[-|]\s*(Airbnb|Vrbo)\s*$/i, "").replace(/\s*Reviews, Deals & Photos.*$/i, "").trim();

  let title = text;
  let town: string | undefined;
  let state: string | undefined;

  if (platform === "airbnb") {
    const match = /^(.*?)\s+-\s+[A-Za-z' ]+ (?:for Rent|for rent) in ([^,]+),\s*([^,]+)(?:,\s*United States)?$/.exec(text);
    if (match) {
      title = match[1].trim();
      town = match[2].trim();
      state = match[3].trim();
    }
  } else {
    const index = text.lastIndexOf(" - ");
    if (index > 0) {
      title = text.slice(0, index).trim();
      town = text.slice(index + 3).trim();
    }
  }

  const bedroomMatch = /(\d+)\s*(?:bedrooms?|bd|br)\b/i.exec(`${rawTitle} ${snippet}`);
  const bedrooms = bedroomMatch ? Number(bedroomMatch[1]) : undefined;

  if (!title) return undefined;
  return { title, town, state, bedrooms };
}
