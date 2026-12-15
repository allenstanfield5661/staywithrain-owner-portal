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
