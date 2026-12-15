# Coast Direct (working name)

A neutral verification site for Mississippi Gulf Coast vacation rentals. A guest pastes an Airbnb or Vrbo link and gets the host's verified direct booking page, a price comparison, and the reason to trust the match.

This folder is a standalone project. It shares nothing with the Stay with Rain owner portal that lives in the parent repository, and it is meant to be moved into its own repository owned by a separate entity. Copy the `coast-direct` folder out, run `git init`, and it works as is.

## Run it

```bash
npm install
npm run dev      # http://localhost:5174
npm test         # URL parsing, lookup, and savings math
npm run build    # typecheck and production build in dist/
```

## What is in the preview

- **Find direct** (`#/find`): paste an Airbnb or Vrbo link. Verified match, known-but-unverified home, unknown home, and bad-link states are all handled. Short share links (`abnb.me`) ask for the full address, because we never fetch or follow platform links.
- **Browse stays** (`#/browse`): filter by Gulf Coast town and verified status.
- **Savings calculator** (`#/calculator`): per booking and per year, with the $25 per door verification fee, an editable platform fee, and a guest-share slider.
- **For hosts** (`#/hosts`): free listing versus verified tier, how verification works, and a claim form that issues a demo code.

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

## Important limits of this preview

- The pilot listings in `src/data/pilot.ts` are real public listings used only by the internal prospecting tool. All listings in `src/data/listings.ts`, which the public pages use, are **made-up sample records** (`sample: true`) with `example.com` booking links. Nothing here is a real Gulf Coast listing, and no real business is shown as verified.
- Claim and notify forms save to the browser's `localStorage` only. There is no backend, email, payment, or admin review yet.
- `verificationCode()` in `src/lib/lookup.ts` is derivable from the listing link, so it proves nothing. A real launch needs random, single-use codes generated and stored server-side, and a check that the code appears in the live listing description.
- The lookup is by listing number only. It never scrapes Airbnb or Vrbo and never guesses a match.
- Fee defaults in `src/lib/savings.ts` (Airbnb 15.5%, Vrbo about 8%, card processing 2.9% + $0.30) are estimates to confirm against current statements. The "Coast Direct payments" option is a planned pilot and does not exist.
- The footer discloses that the owner also operates a vacation rental management company. Confirm that wording before launch.

## Adding real listings

Add a record to `PROPERTIES` and set `sample: false`. Only set `verification.status` to `"verified"` after the ownership check is complete, and always include the `direct` link for verified records (a test enforces this). Outreach targets are in `docs/prospects.md`.

## Suggested next steps

1. Pick the real name and domain, and set up the business entity, Stripe account and email under the new owner.
2. Add a small backend (database plus auth) for host claims, server-issued codes, and an admin review queue.
3. Collect real listings from five or six willing managers and replace the sample data.
4. Subscription billing for the $25 per door fee (Stripe Billing).
5. Review wording with a Mississippi attorney: price comparisons, fee display, the independence disclosure, and any payments or tax service.
