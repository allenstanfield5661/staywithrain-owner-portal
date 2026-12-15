import { requireIdentity } from "../cursor/identity";
import { json, readJson, text } from "../server/http";
import { runLookup } from "../server/lookupCore";
import { withBudget } from "../server/budget";
import { allow } from "../server/rateLimit";
import { getSearch } from "../server/search";
import { findVerified } from "../server/store";

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  if (!allow(`lookup:${identity.sub}`)) {
    return json({ kind: "error", message: "Too many searches in a short time. Wait a minute and try again." }, 429);
  }

  const body = await readJson(request);
  if (!body) return json({ kind: "error", message: "That request could not be read." }, 400);

  const url = text(body.url, 2000);
  if (!url) return json({ kind: "error", message: "Paste an Airbnb or Vrbo listing link to get started." }, 400);

  const provider = getSearch();
  const budgeted = provider ? withBudget(provider, identity.sub) : null;

  try {
    const result = await runLookup(
      { url, title: text(body.title, 200), town: text(body.town, 80) },
      { findVerified, search: budgeted ? budgeted.search : null },
    );
    if (budgeted?.exhausted()) {
      return json({ kind: "error", message: "The daily search limit has been reached. Try again tomorrow." }, 429);
    }
    return json(result);
  } catch (error) {
    console.error("lookup failed", error instanceof Error ? error.message : "unknown");
    return json({ kind: "error", message: "The search did not finish. Try again in a moment." }, 502);
  }
}
