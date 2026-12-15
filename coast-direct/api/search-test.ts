import { requireIdentity } from "../cursor/identity";
import { withBudget } from "../server/budget";
import { guarded, json } from "../server/http";
import { allow } from "../server/rateLimit";
import { getSearch } from "../server/search";
import type { SearchTestResponse } from "../src/lib/apiTypes";

export const POST = guarded(async (request: Request) => {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (!allow(`search-test:${identity.sub}`, 5)) {
    return json({ configured: true, ok: false, results: 0, message: "Wait a minute before testing again." } satisfies SearchTestResponse, 429);
  }

  const provider = getSearch();
  if (!provider) {
    return json({
      configured: false,
      ok: false,
      results: 0,
      message: "No search key is set for this app. Add SERPER_API_KEY under Apps > App Secrets.",
    } satisfies SearchTestResponse);
  }

  const budgeted = withBudget(provider, identity.sub);
  try {
    const results = await budgeted.search("Ocean Springs Mississippi vacation rental");
    return json({
      configured: true,
      ok: results.length > 0,
      results: results.length,
      message: results.length > 0 ? `Search is working. It returned ${results.length} results.` : "The search service answered but returned no results.",
    } satisfies SearchTestResponse);
  } catch (error) {
    const message = budgeted.exhausted()
      ? "The daily search limit has been reached."
      : `The search service refused the request (${error instanceof Error ? error.message : "unknown error"}). Check the key and your Serper credits.`;
    return json({ configured: true, ok: false, results: 0, message } satisfies SearchTestResponse, 502);
  }
});
