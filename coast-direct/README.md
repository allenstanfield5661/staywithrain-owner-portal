# Coast Direct (working name)

A neutral verification site for Mississippi Gulf Coast vacation rentals. A guest pastes an Airbnb or Vrbo link and gets the host's verified direct booking page, a price comparison, and the reason to trust the match.

This folder is a standalone project. It shares nothing with the Stay with Rain owner portal that lives in the parent repository, and it is meant to be moved into its own repository owned by a separate entity. Copy the `coast-direct` folder out, run `git init`, and it works as is.

## Run it

```bash
npm install
npm run dev      # http://localhost:5174, runs the api/ routes too
npm test         # URL parsing, lookup, matcher, finder, and savings math
npm run typecheck
npm run build    # production build in dist/, then database migrations when DATABASE_URL is set
```

## What is in the app

- **Find direct** (`#/find`): paste an Airbnb or Vrbo link. The server looks the home up in the saved verifications first. If it is not there, it searches the web (`site:` queries on the listing number to read the listing title and town from search results, then queries for the host's own booking page) and scores the results. You open the page, confirm it is the same home, and click verify. Short share links (`abnb.me`) ask for the full address.
  - It never requests an Airbnb or Vrbo page. Only a search API is called.
  - When search cannot read the listing, it asks you to type the title and town.
  - When nothing is found, you can paste the host's page and verify by hand, or add the home to the prospect list.
  - Listings outside Mississippi are turned away.
- **Browse stays** (`#/browse`): every verified home from the database, filterable by town. It is empty until you verify some.
- **Savings calculator** (`#/calculator`) and **For hosts** (`#/hosts`, the claim form here is still a local demo).
- **Server routes** in `api/` (compiled by the host as CommonJS through `api/tsconfig.json`; keep that file, or the routes fail to load on the host): `lookup` (POST), `listings` (GET, POST, DELETE), `status` (GET). Each requires the signed-in Grok Build viewer. Only the person who verified a home can change or remove that verification. Search is capped at 20 lookups a minute per viewer (per server instance) and at 200 search queries a day per viewer and 500 a day for the whole app, counted in the database (`server/budget.ts`).

## Search key

Live search needs one secret on the published app: `SERPER_API_KEY` (a Serper.dev key). Add it under Apps > App Secrets and it works with no republish. For local runs, set `SERPER_API_KEY` or `BRAVE_API_KEY` in your shell. Without a key everything else still works, and verifying by hand is available.

## Data

Verified homes live in Postgres (`migrations/001_create_verified_listings.sql`, declared in `cursor-app.json`). Locally, `npm run dev` uses an on-disk PGlite database in `.pglite/` (ignored by git), so no setup is needed.

## Prospecting tool (internal)

`#/prospector` finds homes with no direct booking site and turns them into leads for a direct booking page.

1. Add listings by link, or import a CSV (`url,title,town,bedrooms,nightly_rate,host_name,group`).
2. Check each one with the search links, or run the batch finder below, then set its status and paste any direct page found.
3. Leads are ranked by estimated yearly net savings. Each has a savings breakdown and a draft message (estimates only, no guarantees). Homes sharing a group label are counted as one operator.
4. Everything is stored in the browser. Export to CSV at any time.

Batch finder, which only calls a search API and never fetches Airbnb or Vrbo pages:

```bash
BRAVE_API_KEY=... npm run find-direct -- listings.csv --out results.csv
# or SERPER_API_KEY=...
```

Matching rules are in `src/lib/directMatch.ts`: platforms and aggregators are ignored, and a result scores on repeated listing name, town, bedrooms, booking-engine hints and book-direct wording. Scores of 70 or more are "matched", 45 to 69 "possible", and below that "none". Results from a first hand-run pilot are in `docs/pilot-2026-12-14.md`.

## Important limits

- Nothing is shown as verified until a person clicks verify. Search scores are a guide, not proof of ownership. "Verified" currently means "a reviewer confirmed this", not "the host proved they own it". Host-proved ownership (a code in the listing text) is still a later step.
- "No direct site found" means worth a human look. A host could use a different name that search did not surface.
- Search quality depends on what the search engine has indexed. Some listings will not be readable, and the app asks for the title and town instead.
- The host claim form on `#/hosts` and the prospect list on `#/prospector` save to the browser only. `verificationCode()` in `src/lib/lookup.ts` is a demo and proves nothing.
- Fee defaults in `src/lib/savings.ts` are estimates. The "Coast Direct payments" option is a planned pilot and does not exist.
- The footer discloses that the owner also operates a vacation rental management company. Confirm that wording before launch.

## Adding listings

Use the app: look a home up on Find direct and verify it, or verify it by hand. Outreach targets are in `docs/prospects.md`.

## Suggested next steps

1. Pick the real name and domain, and set up the business entity, Stripe account and email under the new owner.
2. Add a small backend (database plus auth) for host claims, server-issued codes, and an admin review queue.
3. Ask five or six willing managers to claim their homes, and add host-proved ownership (a code placed in the listing text).
4. Subscription billing for the $25 per door fee (Stripe Billing).
5. Review wording with a Mississippi attorney: price comparisons, fee display, the independence disclosure, and any payments or tax service.
