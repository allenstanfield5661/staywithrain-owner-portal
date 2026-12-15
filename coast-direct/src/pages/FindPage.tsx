import { useMemo, useState } from "react";
import { PROPERTIES, type Property } from "../data/listings";
import { RequestForm } from "../components/RequestForm";
import { VerifiedBadge } from "../components/VerifiedBadge";
import { lookupListing, platformLabel, type LookupResult } from "../lib/lookup";
import { PARSE_FAILURE_MESSAGES } from "../lib/parseListingUrl";
import { formatMoney } from "../lib/savings";

const METHOD_TEXT: Record<string, string> = {
  "listing-code": "The host placed a one-time code in their listing description, which proves they control it.",
  "pms-connection": "The host connected their property management system, which confirms the listing and the booking page match.",
  "manual-review": "Our team checked ownership and the direct booking page by hand.",
};

function exampleLinks(): { label: string; url: string }[] {
  const verified = PROPERTIES.find((p) => p.id === "sample-bayou-breezes");
  const vrbo = PROPERTIES.find((p) => p.id === "sample-pass-porch");
  const pending = PROPERTIES.find((p) => p.id === "sample-gulfport-harbor-house");
  const list: { label: string; url: string }[] = [];
  if (verified?.airbnb) list.push({ label: "Try a verified Airbnb link", url: verified.airbnb.url });
  if (vrbo?.vrbo) list.push({ label: "Try a verified Vrbo link", url: vrbo.vrbo.url });
  if (pending?.airbnb) list.push({ label: "Try a host who has not verified", url: pending.airbnb.url });
  list.push({ label: "Try a link we do not have", url: "https://www.airbnb.com/rooms/123456789" });
  return list;
}

function DirectResult({ property, platform }: { property: Property; platform: "airbnb" | "vrbo" }) {
  const direct = property.direct!;
  const platformListing = property[platform]!;
  const gap = platformListing.nightlyFrom - direct.nightlyFrom;
  const percent = platformListing.nightlyFrom > 0 ? Math.round((gap / platformListing.nightlyFrom) * 100) : 0;

  return (
    <section className="card result verified-result" aria-live="polite">
      <div className="result-head">
        <div>
          <p className="town">{property.town}</p>
          <h2>{property.name}</h2>
          <p className="muted">
            {property.bedrooms} bedroom{property.bedrooms === 1 ? "" : "s"} &middot; sleeps {property.sleeps} &middot; hosted by{" "}
            {property.host.name}
          </p>
        </div>
        <VerifiedBadge status="verified" />
      </div>

      <div className="compare">
        <div className="compare-col">
          <p className="compare-label">{platformLabel(platform)}</p>
          <p className="compare-price">{formatMoney(platformListing.nightlyFrom)}</p>
          <p className="muted small">per night, from</p>
          {platformListing.reviews ? (
            <p className="small">
              {platformListing.rating} stars &middot; {platformListing.reviews} reviews
            </p>
          ) : null}
        </div>
        <div className="compare-col direct">
          <p className="compare-label">Book direct</p>
          <p className="compare-price">{formatMoney(direct.nightlyFrom)}</p>
          <p className="muted small">per night, from</p>
          {direct.reviews ? (
            <p className="small">
              {direct.rating} stars &middot; {direct.reviews} direct-stay reviews
            </p>
          ) : (
            <p className="small">New to direct booking</p>
          )}
        </div>
      </div>

      {gap > 0 && (
        <p className="save-line">
          Booking direct is about <strong>{percent}% less</strong> per night. The sample rates are illustrative.
        </p>
      )}

      <div className="card-actions">
        <a className="button primary large" href={direct.url} target="_blank" rel="noopener noreferrer">
          Go to the host&apos;s direct booking page
        </a>
        <a className="button" href={platformListing.url} target="_blank" rel="noopener noreferrer">
          See it on {platformLabel(platform)}
        </a>
      </div>

      <div className="verification-note">
        <h4>Why you can trust this match</h4>
        <p>{METHOD_TEXT[property.verification.method ?? "manual-review"]}</p>
        <p className="muted small">
          Verified on {property.verification.verifiedOn}. Direct bookings use {direct.engine}. Dates, rates, taxes and
          cancellation terms are set by the host, so check the total on their page.
        </p>
      </div>
    </section>
  );
}

function ResultView({ result }: { result: LookupResult }) {
  if (result.kind === "error") {
    return (
      <div className="notice error" role="alert">
        {PARSE_FAILURE_MESSAGES[result.reason]}
      </div>
    );
  }

  if (result.kind === "verified") {
    return <DirectResult property={result.property} platform={result.platform} />;
  }

  if (result.kind === "pending") {
    const { property, platform } = result;
    return (
      <section className="card result" aria-live="polite">
        <div className="result-head">
          <div>
            <p className="town">{property.town}</p>
            <h2>{property.name}</h2>
            <p className="muted">
              We know this home, but its host has not verified a direct booking page yet.
            </p>
          </div>
          <VerifiedBadge status="pending" />
        </div>
        <RequestForm
          reference={property[platform]?.id ?? property.id}
          platformName={platformLabel(platform)}
          heading="Want us to tell you when a direct link is available?"
        />
      </section>
    );
  }

  return (
    <section className="card result" aria-live="polite">
      <h2>We do not have that home yet</h2>
      <p>
        Coast Direct is just getting started, and only verified hosts appear with a direct link. We never guess a match,
        because sending you to the wrong house helps nobody.
      </p>
      <RequestForm
        reference={result.reference}
        platformName={platformLabel(result.platform)}
        heading="Get an email if this host joins"
      />
      <p className="muted small">
        Hosting this home? <a href="#/hosts">Claim it for free</a>.
      </p>
    </section>
  );
}

export function FindPage() {
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const examples = useMemo(exampleLinks, []);
  const result = useMemo(() => (submitted === null ? null : lookupListing(submitted)), [submitted]);

  function run(value: string) {
    setInput(value);
    setSubmitted(value);
  }

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <p className="eyebrow">Mississippi Gulf Coast stays</p>
          <h1>Found a place on Airbnb or Vrbo? See if you can book the same host direct.</h1>
          <p className="lede">
            Paste the link. If the host has verified their direct booking page with us, you get the link, the price
            side by side, and the reason to trust it. Free for guests and free for hosts to list.
          </p>

          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(input);
            }}
          >
            <label htmlFor="listing-url" className="sr-only">
              Airbnb or Vrbo listing link
            </label>
            <input
              id="listing-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder="Paste an Airbnb or Vrbo link"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="button primary large">
              Find direct booking
            </button>
          </form>

          <div className="chips" aria-label="Sample links to try">
            {examples.map((example) => (
              <button key={example.url} type="button" className="chip" onClick={() => run(example.url)}>
                {example.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="content">
        {result ? <ResultView result={result} /> : null}

        <div className="steps">
          <div>
            <span className="step-num">1</span>
            <h3>Paste</h3>
            <p>Copy the address of the Airbnb or Vrbo listing you like.</p>
          </div>
          <div>
            <span className="step-num">2</span>
            <h3>Match</h3>
            <p>We look it up against hosts we have verified. We never guess.</p>
          </div>
          <div>
            <span className="step-num">3</span>
            <h3>Book direct</h3>
            <p>Go straight to the host&apos;s own booking page and keep more of your money.</p>
          </div>
        </div>
      </section>
    </>
  );
}
