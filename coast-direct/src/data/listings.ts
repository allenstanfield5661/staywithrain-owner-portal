import type { Platform } from "../lib/parseListingUrl";

export type VerificationStatus = "verified" | "pending";
export type VerificationMethod = "listing-code" | "pms-connection" | "manual-review";

export interface PlatformListing {
  id: string;
  url: string;
  rating?: number;
  reviews?: number;
  nightlyFrom: number;
}

export interface DirectListing {
  url: string;
  engine: string;
  nightlyFrom: number;
  rating?: number;
  reviews?: number;
}

export interface Property {
  id: string;
  name: string;
  town: Town;
  bedrooms: number;
  sleeps: number;
  blurb: string;
  host: { name: string; type: "owner" | "manager"; since: number };
  airbnb?: PlatformListing & { slug?: string };
  vrbo?: PlatformListing;
  direct?: DirectListing;
  verification: {
    status: VerificationStatus;
    method?: VerificationMethod;
    verifiedOn?: string;
  };
  /** Demo records use made-up hosts and listing numbers. Real records must set this to false. */
  sample: boolean;
}

export const TOWNS = [
  "Bay St. Louis",
  "Waveland",
  "Diamondhead",
  "Pass Christian",
  "Long Beach",
  "Gulfport",
  "Biloxi",
  "D'Iberville",
  "Ocean Springs",
] as const;

export type Town = (typeof TOWNS)[number];

export const PROPERTIES: Property[] = [
  {
    id: "sample-bayou-breezes",
    name: "Sample: Bayou Breezes Cottage",
    town: "Ocean Springs",
    bedrooms: 3,
    sleeps: 8,
    blurb: "Golf-cart friendly cottage a few minutes from downtown Ocean Springs.",
    host: { name: "Sample Host A", type: "owner", since: 2021 },
    airbnb: { id: "900000001", url: "https://www.airbnb.com/rooms/900000001", rating: 4.9, reviews: 112, nightlyFrom: 245, slug: "sample-bayou-breezes" },
    vrbo: { id: "9000001", url: "https://www.vrbo.com/9000001", rating: 4.8, reviews: 31, nightlyFrom: 250 },
    direct: { url: "https://example.com/sample-bayou-breezes", engine: "Sample booking engine", nightlyFrom: 219, rating: 5, reviews: 14 },
    verification: { status: "verified", method: "listing-code", verifiedOn: "2026-12-01" },
    sample: true,
  },
  {
    id: "sample-oyster-row-loft",
    name: "Sample: Oyster Row Loft",
    town: "Ocean Springs",
    bedrooms: 1,
    sleeps: 4,
    blurb: "Walk to the Fort Maxwell shops and the harbor from a one-bedroom loft.",
    host: { name: "Sample Coast Rentals A", type: "manager", since: 2019 },
    airbnb: { id: "900000002", url: "https://www.airbnb.com/rooms/900000002", rating: 4.85, reviews: 203, nightlyFrom: 148 },
    direct: { url: "https://example.com/sample-oyster-row-loft", engine: "Sample PMS engine", nightlyFrom: 132, rating: 4.9, reviews: 41 },
    verification: { status: "verified", method: "pms-connection", verifiedOn: "2026-11-20" },
    sample: true,
  },
  {
    id: "sample-beachfront-bliss",
    name: "Sample: Seabreeze Beachfront Condo",
    town: "Biloxi",
    bedrooms: 2,
    sleeps: 6,
    blurb: "Second-floor beachfront condo with pool and tennis on the Biloxi shore.",
    host: { name: "Sample Coast Rentals A", type: "manager", since: 2019 },
    airbnb: { id: "900000003", url: "https://www.airbnb.com/rooms/900000003", rating: 4.92, reviews: 177, nightlyFrom: 215 },
    vrbo: { id: "9000003", url: "https://www.vrbo.com/9000003", rating: 4.9, reviews: 64, nightlyFrom: 225 },
    direct: { url: "https://example.com/sample-seabreeze", engine: "Sample PMS engine", nightlyFrom: 189, rating: 4.9, reviews: 26 },
    verification: { status: "verified", method: "pms-connection", verifiedOn: "2026-11-20" },
    sample: true,
  },
  {
    id: "sample-casino-weekender",
    name: "Sample: Point Cadet Weekender",
    town: "Biloxi",
    bedrooms: 2,
    sleeps: 5,
    blurb: "Quiet two-bedroom close to the casinos and the Biloxi Lighthouse.",
    host: { name: "Sample Host B", type: "owner", since: 2023 },
    vrbo: { id: "9000004", url: "https://www.vrbo.com/9000004", rating: 4.7, reviews: 22, nightlyFrom: 169 },
    direct: { url: "https://example.com/sample-point-cadet", engine: "Sample booking engine", nightlyFrom: 149 },
    verification: { status: "verified", method: "listing-code", verifiedOn: "2026-12-05" },
    sample: true,
  },
  {
    id: "sample-gulfport-harbor-house",
    name: "Sample: Gulfport Harbor House",
    town: "Gulfport",
    bedrooms: 4,
    sleeps: 10,
    blurb: "Roomy four-bedroom family home with a fenced yard, minutes from the harbor.",
    host: { name: "Sample Host C", type: "owner", since: 2020 },
    airbnb: { id: "900000005", url: "https://www.airbnb.com/rooms/900000005", rating: 4.78, reviews: 88, nightlyFrom: 310 },
    verification: { status: "pending" },
    sample: true,
  },
  {
    id: "sample-long-beach-bungalow",
    name: "Sample: Long Beach Bungalow",
    town: "Long Beach",
    bedrooms: 2,
    sleeps: 6,
    blurb: "Beach-block bungalow near the Long Beach harbor and Friendship Oak.",
    host: { name: "Sample Host D", type: "owner", since: 2022 },
    airbnb: { id: "900000006", url: "https://www.airbnb.com/rooms/900000006", rating: 4.95, reviews: 57, nightlyFrom: 178 },
    vrbo: { id: "9000006", url: "https://www.vrbo.com/9000006", rating: 4.9, reviews: 19, nightlyFrom: 182 },
    direct: { url: "https://example.com/sample-long-beach-bungalow", engine: "Sample booking engine", nightlyFrom: 159, rating: 5, reviews: 9 },
    verification: { status: "verified", method: "listing-code", verifiedOn: "2026-11-28" },
    sample: true,
  },
  {
    id: "sample-pass-porch",
    name: "Sample: Scenic Drive Porch House",
    town: "Pass Christian",
    bedrooms: 3,
    sleeps: 8,
    blurb: "Wraparound porch a short walk from the harbor and the beach.",
    host: { name: "Sample Coast Rentals B", type: "manager", since: 2017 },
    airbnb: { id: "900000007", url: "https://www.airbnb.com/rooms/900000007", rating: 4.88, reviews: 241, nightlyFrom: 289 },
    vrbo: { id: "9000007", url: "https://www.vrbo.com/9000007", rating: 4.87, reviews: 96, nightlyFrom: 295 },
    direct: { url: "https://example.com/sample-scenic-drive", engine: "Sample PMS engine", nightlyFrom: 259, rating: 4.9, reviews: 38 },
    verification: { status: "verified", method: "pms-connection", verifiedOn: "2026-11-12" },
    sample: true,
  },
  {
    id: "sample-bsl-depot-cottage",
    name: "Sample: Depot District Cottage",
    town: "Bay St. Louis",
    bedrooms: 2,
    sleeps: 6,
    blurb: "Restored cottage near Old Town with a courtyard and golf-cart parking.",
    host: { name: "Sample Coast Rentals B", type: "manager", since: 2017 },
    airbnb: { id: "900000008", url: "https://www.airbnb.com/rooms/900000008", rating: 4.91, reviews: 149, nightlyFrom: 232 },
    vrbo: { id: "9000008", url: "https://www.vrbo.com/9000008", rating: 4.9, reviews: 52, nightlyFrom: 238 },
    direct: { url: "https://example.com/sample-depot-cottage", engine: "Sample PMS engine", nightlyFrom: 205, rating: 4.9, reviews: 33 },
    verification: { status: "verified", method: "pms-connection", verifiedOn: "2026-11-12" },
    sample: true,
  },
  {
    id: "sample-bsl-canal-retreat",
    name: "Sample: Canal Retreat with Dock",
    town: "Bay St. Louis",
    bedrooms: 3,
    sleeps: 8,
    blurb: "Bring the boat. Private dock on the canal and a short ride to town.",
    host: { name: "Sample Host E", type: "owner", since: 2021 },
    vrbo: { id: "9000009", url: "https://www.vrbo.com/9000009", rating: 4.85, reviews: 40, nightlyFrom: 275 },
    direct: { url: "https://example.com/sample-canal-retreat", engine: "Sample booking engine", nightlyFrom: 249, rating: 4.9, reviews: 11 },
    verification: { status: "verified", method: "manual-review", verifiedOn: "2026-12-08" },
    sample: true,
  },
  {
    id: "sample-waveland-beach-house",
    name: "Sample: Waveland Beach House",
    town: "Waveland",
    bedrooms: 3,
    sleeps: 8,
    blurb: "Steps to the Mississippi Sound with a big front porch for sunsets.",
    host: { name: "Sample Host F", type: "owner", since: 2018 },
    airbnb: { id: "900000010", url: "https://www.airbnb.com/rooms/900000010", rating: 4.82, reviews: 130, nightlyFrom: 305 },
    direct: { url: "https://example.com/sample-waveland-beach-house", engine: "Sample booking engine", nightlyFrom: 269, rating: 4.9, reviews: 18 },
    verification: { status: "verified", method: "listing-code", verifiedOn: "2026-12-02" },
    sample: true,
  },
  {
    id: "sample-diamondhead-golf-villa",
    name: "Sample: Diamondhead Golf Villa",
    town: "Diamondhead",
    bedrooms: 3,
    sleeps: 6,
    blurb: "Villa on the Diamondhead fairway with a screened lanai.",
    host: { name: "Sample Host G", type: "owner", since: 2024 },
    airbnb: { id: "900000011", url: "https://www.airbnb.com/rooms/900000011", rating: 4.96, reviews: 34, nightlyFrom: 220 },
    verification: { status: "pending" },
    sample: true,
  },
  {
    id: "sample-diberville-lodge",
    name: "Sample: D'Iberville Fishing Lodge",
    town: "D'Iberville",
    bedrooms: 4,
    sleeps: 12,
    blurb: "Big-group lodge with boat parking, close to the back bay.",
    host: { name: "Sample Host H", type: "owner", since: 2022 },
    vrbo: { id: "9000012", url: "https://www.vrbo.com/9000012", rating: 4.74, reviews: 47, nightlyFrom: 340 },
    direct: { url: "https://example.com/sample-diberville-lodge", engine: "Sample booking engine", nightlyFrom: 299, rating: 4.8, reviews: 8 },
    verification: { status: "verified", method: "listing-code", verifiedOn: "2026-12-10" },
    sample: true,
  },
];
