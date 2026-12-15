import type { Prospect } from "../lib/prospects";

/**
 * Four public Ocean Springs and Biloxi listings checked by hand with web searches on 2026-12-14.
 * They are real listings, so treat them as private prospecting notes, not public site content.
 * The last two rows are unchecked; they share listing copy with the unmatched pair and may be one operator.
 */
export const PILOT_PROSPECTS: Prospect[] = [
  {
    id: "pilot-bonito-breeze",
    url: "https://www.airbnb.com/rooms/1409670421964287468",
    title: "Bonito Breeze | Private 3BR Coastal Oasis | Pool",
    town: "Ocean Springs",
    bedrooms: 3,
    status: "matched",
    directUrl:
      "https://book.mchpropertiesgroup.com/property-details/9b62481a-2179-4979-a48f-c1e7a50f5484/bonito-breeze-private-3br-coastal-oasis-pool",
    notes: "Direct page found on the host's own booking site (MCH Properties). Also on Vrbo 4573359.",
  },
  {
    id: "pilot-sea-breeze-310",
    url: "https://www.airbnb.com/rooms/1680499716117104607",
    title: "Sea Breeze 310 | Condo Directly on the Beach!",
    town: "Biloxi",
    bedrooms: 2,
    status: "matched",
    directUrl: "https://www.vacationsgulfcoast.com/biloxi-gulfport-vacation-rentals/sea-breeze-310",
    notes:
      "Direct page on Dunn Deal Properties. Another site (condoinbiloxi.com) also shows a unit 310 with a different street number, so confirm which operator controls this listing before outreach.",
  },
  {
    id: "pilot-southern-exposure",
    url: "https://www.airbnb.com/rooms/52455416",
    title: "3BR/2BA w/GOLF CART! Near beach! Southern Exposure",
    town: "Ocean Springs",
    bedrooms: 3,
    groupName: "Possible same operator (shared listing copy)",
    status: "none",
    notes: "No direct site found. Airbnb rating 4.97 from 115 reviews, also on Vrbo 2467794. Vrbo showed a one-night price near $210 including fees in December.",
  },
  {
    id: "pilot-mr-willies",
    url: "https://www.airbnb.com/rooms/1186481416928518728",
    title: "3BR/2.5BA in the heart of Downtown Ocean Springs! Mr. Willie's Coastal Retreat",
    town: "Ocean Springs",
    bedrooms: 3,
    groupName: "Possible same operator (shared listing copy)",
    status: "none",
    notes: "No direct site found. Also on Vrbo 4071225. Listing mentions a next-door sister home, Ms Annie's Coastal Hideaway.",
  },
  {
    id: "pilot-twin-oaks",
    url: "https://www.airbnb.com/rooms/613966222044553255",
    title: "3BR/2BA Close to beach & Downtown Ocean Springs! Twin Oaks",
    town: "Ocean Springs",
    bedrooms: 3,
    groupName: "Possible same operator (shared listing copy)",
    status: "unchecked",
    notes: "Not yet searched. Listing text closely mirrors Southern Exposure.",
  },
  {
    id: "pilot-shorebound",
    url: "https://www.airbnb.com/rooms/1410223667560612372",
    title: "3BR/2.5BA near Beach & Downtown! Shorebound",
    town: "Ocean Springs",
    bedrooms: 3,
    groupName: "Possible same operator (shared listing copy)",
    status: "unchecked",
    notes: "Not yet searched.",
  },
];
