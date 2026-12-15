import { requireIdentity } from "../cursor/identity";
import { json } from "../server/http";
import { getSearch } from "../server/search";
import type { StatusResponse } from "../src/lib/apiTypes";

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const body: StatusResponse = { searchConfigured: getSearch() !== null, viewerName: identity.name || "" };
  return json(body);
}
