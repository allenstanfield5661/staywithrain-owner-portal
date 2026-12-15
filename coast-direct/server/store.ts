import type { Platform } from "../src/lib/parseListingUrl";
import type { VerificationMethod, VerifiedRecord } from "../src/lib/apiTypes";
import { sql } from "./db";

interface Row {
  id: number | string;
  platform: Platform;
  listing_ref: string;
  listing_url: string;
  title: string;
  town: string;
  direct_url: string;
  method: VerificationMethod;
  notes: string;
  verified_at: string | Date;
}

function toRecord(row: Row): VerifiedRecord {
  return {
    id: Number(row.id),
    platform: row.platform,
    listingRef: row.listing_ref,
    listingUrl: row.listing_url,
    title: row.title,
    town: row.town,
    directUrl: row.direct_url,
    method: row.method,
    notes: row.notes,
    verifiedAt: new Date(row.verified_at).toISOString(),
  };
}

const COLUMNS = "id, platform, listing_ref, listing_url, title, town, direct_url, method, notes, verified_at";

export async function listVerified(): Promise<VerifiedRecord[]> {
  const rows = await sql<Row>(`select ${COLUMNS} from verified_listings order by verified_at desc limit 500`);
  return rows.map(toRecord);
}

export async function findVerified(platform: Platform, ref: string): Promise<VerifiedRecord | undefined> {
  const rows = await sql<Row>(
    `select ${COLUMNS} from verified_listings where platform = $1 and listing_ref = $2 limit 1`,
    [platform, ref],
  );
  return rows[0] ? toRecord(rows[0]) : undefined;
}

export interface NewVerification {
  platform: Platform;
  listingRef: string;
  listingUrl: string;
  title: string;
  town: string;
  directUrl: string;
  method: VerificationMethod;
  notes: string;
  verifiedBy: string;
}

/** Saves a verification. Returns undefined when another viewer already owns the record for this home. */
export async function saveVerified(input: NewVerification): Promise<VerifiedRecord | undefined> {
  const rows = await sql<Row>(
    `insert into verified_listings (platform, listing_ref, listing_url, title, town, direct_url, method, notes, verified_by)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (platform, listing_ref) do update set
       listing_url = excluded.listing_url,
       title = excluded.title,
       town = excluded.town,
       direct_url = excluded.direct_url,
       method = excluded.method,
       notes = excluded.notes,
       verified_at = now()
     where verified_listings.verified_by = excluded.verified_by
     returning ${COLUMNS}`,
    [
      input.platform,
      input.listingRef,
      input.listingUrl,
      input.title,
      input.town,
      input.directUrl,
      input.method,
      input.notes,
      input.verifiedBy,
    ],
  );
  return rows[0] ? toRecord(rows[0]) : undefined;
}

/** Removes a verification only when the given viewer created it. */
export async function removeVerified(id: number, viewer: string): Promise<boolean> {
  const rows = await sql<{ id: number }>(
    "delete from verified_listings where id = $1 and verified_by = $2 returning id",
    [id, viewer],
  );
  return rows.length > 0;
}
