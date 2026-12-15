import { requireIdentity } from "../cursor/identity";
import { guarded, json } from "../server/http";
import { getSearch } from "../server/search";
import type { StatusResponse } from "../src/lib/apiTypes";

export const GET = guarded(async (request: Request) => {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const body: StatusResponse = { searchConfigured: getSearch() !== null, viewerName: identity.name || "" };
  return json(body);
});
