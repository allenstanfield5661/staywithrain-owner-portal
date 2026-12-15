import { requireIdentity } from "../cursor/identity";
import { guarded, json, readJson, text } from "../server/http";
import { listVerified, removeVerified, saveVerified } from "../server/store";
import { isPlatformOrAggregator } from "../src/lib/directMatch";
import { parseListingUrl } from "../src/lib/parseListingUrl";
import { safeHttpUrl } from "../src/lib/url";

export const GET = guarded(async (request: Request) => {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  return json({ listings: await listVerified() });
});

export const POST = guarded(async (request: Request) => {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const body = await readJson(request);
  if (!body) return json({ error: "That request could not be read." }, 400);

  const listingUrl = safeHttpUrl(text(body.url, 2000));
  const parsed = listingUrl ? parseListingUrl(listingUrl) : undefined;
  if (!listingUrl || !parsed || !parsed.ok) {
    return json({ error: "Paste the full Airbnb or Vrbo link for this home." }, 400);
  }

  const directUrl = safeHttpUrl(text(body.directUrl, 2000));
  if (!directUrl || isPlatformOrAggregator(directUrl)) {
    return json({ error: "Enter the host's own booking page, not an Airbnb, Vrbo or travel-site link." }, 400);
  }

  const title = text(body.title, 200);
  if (!title) return json({ error: "Add the listing title so the home can be found later." }, 400);

  const method = body.method === "search-match" ? "search-match" : "manual-review";
  const record = await saveVerified({
    platform: parsed.platform,
    listingRef: parsed.id ?? parsed.slug,
    listingUrl,
    title,
    town: text(body.town, 80),
    directUrl,
    method,
    notes: text(body.notes, 500),
    verifiedBy: identity.sub,
  });
  if (!record) return json({ error: "Another reviewer already verified this home, so only they can change it." }, 409);
  return json({ record }, 201);
});

export const DELETE = guarded(async (request: Request) => {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;

  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return json({ error: "Missing listing id." }, 400);
  const removed = await removeVerified(id, identity.sub);
  return json({ removed }, removed ? 200 : 404);
});
