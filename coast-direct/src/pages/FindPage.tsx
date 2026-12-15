import { useEffect, useState } from "react";
import { VerifiedBadge } from "../components/VerifiedBadge";
import { VerifyForm } from "../components/VerifyForm";
import { api } from "../lib/api";
import type { LookupWithTrace, ScoredCandidate, SearchTestResponse, SearchTraceEntry, VerifiedRecord } from "../lib/apiTypes";
import { hostOf } from "../lib/directMatch";
import { platformLabel } from "../lib/lookup";
import { appendProspect } from "../lib/prospectStore";
import { safeHttpUrl } from "../lib/url";

const METHOD_TEXT: Record<string, string> = {
  "search-match": "A reviewer found this page through search and confirmed it is the same home.",
  "manual-review": "A reviewer checked the home and the booking page by hand.",
};

const TRY_LINKS = [
  { label: "Try: Bonito Breeze, Ocean Springs", url: "https://www.airbnb.com/rooms/1409670421964287468" },
  { label: "Try: Southern Exposure, Ocean Springs", url: "https://www.airbnb.com/rooms/52455416" },
  { label: "Try: Sea Breeze 310, Biloxi", url: "https://www.airbnb.com/rooms/1680499716117104607" },
];

function CandidateRow({
  candidate,
  primary,
  action,
  below,
}: {
  candidate: ScoredCandidate;
  primary?: boolean;
  action?: React.ReactNode;
  below?: React.ReactNode;
}) {
  const href = safeHttpUrl(candidate.url);
  return (
    <li className={`candidate${primary ? " primary" : ""}`}>
      <div>
        <p className="candidate-title">{candidate.title || hostOf(candidate.url)}</p>
        <p className="muted small">
          {hostOf(candidate.url)}
          {candidate.engine ? ` \u00b7 ${candidate.engine}` : ""} &middot; match score {candidate.score}
        </p>
        <p className="small">{candidate.reasons.join(". ")}</p>
      </div>
      <div className="candidate-actions">
        {href ? (
          <a className="button" href={href} target="_blank" rel="noopener noreferrer">
            Open page
          </a>
        ) : null}
        {action}
      </div>
      {below ? <div className="candidate-below">{below}</div> : null}
    </li>
  );
}

function VerifiedCard({ record, onRemoved }: { record: VerifiedRecord; onRemoved: () => void }) {
  const direct = safeHttpUrl(record.directUrl);
  const platformUrl = safeHttpUrl(record.listingUrl);
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!confirm("Remove this verification?")) return;
    setBusy(true);
    try {
      const { removed } = await api.remove(record.id);
      if (removed) onRemoved();
      else alert("Only the person who verified this home can remove it.");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Could not remove it. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card result verified-result" aria-live="polite">
      <div className="result-head">
        <div>
          <p className="town">{record.town || "Mississippi Gulf Coast"}</p>
          <h2>{record.title}</h2>
          <p className="muted">Found from your {platformLabel(record.platform)} link</p>
        </div>
        <VerifiedBadge status="verified" />
      </div>
      <div className="card-actions">
        {direct ? (
          <a className="button primary large" href={direct} target="_blank" rel="noopener noreferrer">
            Go to the host&apos;s direct booking page
          </a>
        ) : null}
        {platformUrl ? (
          <a className="button" href={platformUrl} target="_blank" rel="noopener noreferrer">
            See it on {platformLabel(record.platform)}
          </a>
        ) : null}
      </div>
      <div className="verification-note">
        <h4>Why you can trust this match</h4>
        <p>{METHOD_TEXT[record.method]}</p>
        {record.notes ? <p className="small">Notes: {record.notes}</p> : null}
        <p className="muted small">
          Verified {new Date(record.verifiedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}. Compare dates,
          totals, taxes and cancellation terms on both sites before you book.
        </p>
        <button className="button" type="button" onClick={remove} disabled={busy}>
          Remove verification
        </button>
      </div>
    </section>
  );
}

function TracePanel({ trace }: { trace?: SearchTraceEntry[] }) {
  if (!trace || trace.length === 0) return null;
  return (
    <details className="trace">
      <summary>How we searched ({trace.length} search{trace.length === 1 ? "" : "es"})</summary>
      <ul>
        {trace.map((t, i) => (
          <li key={`${t.query}-${i}`}>
            <code>{t.query}</code>: {t.error ? `failed (${t.error})` : `${t.results} result${t.results === 1 ? "" : "s"}`}
            {t.topHosts.length > 0 ? ` from ${t.topHosts.join(", ")}` : ""}
          </li>
        ))}
      </ul>
    </details>
  );
}

function ResultView({
  result,
  url,
  onResult,
  onRetryWithDetails,
}: {
  result: LookupWithTrace;
  url: string;
  onResult: (r: LookupWithTrace) => void;
  onRetryWithDetails: (title: string, town: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [town, setTown] = useState("");
  const [added, setAdded] = useState(false);

  const verified = (record: VerifiedRecord) => onResult({ kind: "verified", record });

  switch (result.kind) {
    case "error":
      return (
        <div className="notice error" role="alert">
          {result.message}
        </div>
      );

    case "verified":
      return <VerifiedCard record={result.record} onRemoved={() => onResult({ kind: "needs-details", platform: result.record.platform, reference: result.record.listingRef })} />;

    case "found":
      return (
        <section className="card result" aria-live="polite">
          <p className="town">{result.listing.town ?? "Mississippi Gulf Coast"}</p>
          <h2>{result.listing.title}</h2>
          <p className="muted">
            {result.status === "matched"
              ? "We found a page that looks like this home's own booking page."
              : "We found a possible direct page. It is less certain, so check it carefully."}
          </p>
          <ul className="candidates">
            <PrimaryCandidate
              candidate={result.best}
              listingUrl={url}
              title={result.listing.title}
              town={result.listing.town}
              onVerified={verified}
            />
            {result.others.map((c) => (
              <CandidateRow key={c.url} candidate={c} />
            ))}
          </ul>
          <p className="muted small">
            Open the page first. Only verify it if it is the same home, run by the same host.
          </p>
        </section>
      );

    case "none":
      return (
        <section className="card result" aria-live="polite">
          <p className="town">{result.listing.town ?? "Mississippi Gulf Coast"}</p>
          <h2>{result.listing.title}</h2>
          <p>
            We did not find a direct booking page for this home. That does not prove it has none, so try searching the
            name yourself too.
          </p>
          {result.others.length > 0 ? (
            <>
              <h4>Closest results we did not trust</h4>
              <ul className="candidates">
                {result.others.map((c) => (
                  <CandidateRow key={c.url} candidate={c} />
                ))}
              </ul>
            </>
          ) : null}
          <VerifyForm
            listingUrl={url}
            defaultTitle={result.listing.title}
            defaultTown={result.listing.town}
            method="manual-review"
            heading="Know the host's booking page? Verify it yourself"
            onVerified={verified}
          />
          <div className="card-actions">
            <button
              className="button"
              type="button"
              disabled={added}
              onClick={() => {
                appendProspect({
                  id: `find-${Date.now().toString(36)}`,
                  url,
                  title: result.listing.title,
                  town: result.listing.town ?? "",
                  bedrooms: result.listing.bedrooms,
                  status: "none",
                  notes: "Added from a live search with no direct site found.",
                });
                setAdded(true);
              }}
            >
              {added ? "Added to prospect list" : "Add to prospect list"}
            </button>
            {added ? <a className="button" href="#/prospector">Open prospect list</a> : null}
          </div>
        </section>
      );

    case "needs-details":
      return (
        <section className="card result" aria-live="polite">
          <h2>We could not read that listing</h2>
          <p>
            Search did not show us the {platformLabel(result.platform)} page, and we never open the platform page
            ourselves. Type the listing title and town as you see them and we will search from that.
          </p>
          <form
            className="request-form"
            onSubmit={(e) => {
              e.preventDefault();
              onRetryWithDetails(title, town);
            }}
          >
            <label className="field">
              Listing title
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="field">
              Town
              <input type="text" value={town} onChange={(e) => setTown(e.target.value)} placeholder="Ocean Springs" />
            </label>
            <button className="button primary" type="submit">
              Search again
            </button>
          </form>
        </section>
      );

    case "outside-area":
      return (
        <div className="notice" role="status">
          That home is in {result.listing.town ? `${result.listing.town}, ` : ""}
          {result.state ?? "another state"}. Coast Direct covers the Mississippi Gulf Coast only for now.
        </div>
      );

    case "search-unavailable":
      return (
        <section className="card result" aria-live="polite">
          <h2>Live search is not switched on yet</h2>
          <p>
            Searching the web needs a search key. Add <strong>SERPER_API_KEY</strong> under Apps &gt; App Secrets and it
            starts working with no republish. You can still verify a home by hand below.
          </p>
          <VerifyForm
            listingUrl={url}
            defaultTitle={result.listing?.title}
            defaultTown={result.listing?.town}
            method="manual-review"
            heading="Verify by hand"
            onVerified={verified}
          />
        </section>
      );
  }
}

function PrimaryCandidate({
  candidate,
  listingUrl,
  title,
  town,
  onVerified,
}: {
  candidate: ScoredCandidate;
  listingUrl: string;
  title: string;
  town?: string;
  onVerified: (record: VerifiedRecord) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <CandidateRow
      candidate={candidate}
      primary
      action={
        <button className="button primary" type="button" onClick={() => setOpen((o) => !o)}>
          {open ? "Close" : "Verify with this page"}
        </button>
      }
      below={
        open ? (
          <VerifyForm
            listingUrl={listingUrl}
            defaultTitle={title}
            defaultTown={town}
            defaultDirectUrl={candidate.url}
            method="search-match"
            heading="Confirm the match"
            onVerified={onVerified}
          />
        ) : null
      }
    />
  );
}

export function FindPage() {
  const [input, setInput] = useState("");
  const [submittedUrl, setSubmittedUrl] = useState("");
  const [result, setResult] = useState<LookupWithTrace | null>(null);
  const [busy, setBusy] = useState(false);
  const [searchConfigured, setSearchConfigured] = useState<boolean | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<SearchTestResponse | null>(null);

  useEffect(() => {
    api.status().then((s) => setSearchConfigured(s.searchConfigured)).catch(() => setSearchConfigured(null));
  }, []);

  async function checkSearch() {
    setTesting(true);
    setTestResult(null);
    try {
      setTestResult(await api.searchTest());
    } catch (e) {
      setTestResult({ configured: true, ok: false, results: 0, message: e instanceof Error ? e.message : "The check did not finish." });
    } finally {
      setTesting(false);
    }
  }

  async function run(url: string, details?: { title: string; town: string }) {
    setBusy(true);
    setSubmittedUrl(url);
    setResult(null);
    try {
      setResult(await api.lookup({ url, ...(details ?? {}) }));
    } catch (e) {
      setResult({ kind: "error", message: e instanceof Error ? e.message : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <p className="eyebrow">Mississippi Gulf Coast stays</p>
          <h1>Found a place on Airbnb or Vrbo? See if you can book the same host direct.</h1>
          <p className="lede">
            Paste the link. We search the web for the host&apos;s own booking page, and you confirm the match before it
            counts as verified. Free for guests and free for hosts to list.
          </p>

          <form
            className="lookup"
            onSubmit={(e) => {
              e.preventDefault();
              void run(input);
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
            <button type="submit" className="button primary large" disabled={busy}>
              {busy ? "Searching..." : "Find direct booking"}
            </button>
          </form>

          <div className="chips" aria-label="Real listings to try">
            {TRY_LINKS.map((example) => (
              <button
                key={example.url}
                type="button"
                className="chip"
                onClick={() => {
                  setInput(example.url);
                  void run(example.url);
                }}
              >
                {example.label}
              </button>
            ))}
          </div>
          <p className="hero-note">
            <button type="button" className="link-button" onClick={() => void checkSearch()} disabled={testing}>
              {testing ? "Checking search..." : "Check that search is working"}
            </button>
            {testResult ? (
              <span className={testResult.ok ? "check-ok" : "check-bad"} role="status">
                {" "}
                {testResult.message}
              </span>
            ) : null}
          </p>
          {searchConfigured === false ? (
            <p className="hero-note">Live search needs a search key before it can look beyond homes you have verified.</p>
          ) : null}
        </div>
      </section>

      <section className="content">
        {busy ? (
          <div className="notice" role="status">
            Searching the web for this home&apos;s booking page. This takes a few seconds.
          </div>
        ) : null}
        {result ? (
          <ResultView
            result={result}
            url={submittedUrl}
            onResult={setResult}
            onRetryWithDetails={(title, town) => void run(submittedUrl, { title, town })}
          />
        ) : null}
        {result ? <TracePanel trace={result.trace} /> : null}

        <div className="steps">
          <div>
            <span className="step-num">1</span>
            <h3>Paste</h3>
            <p>Copy the address of the Airbnb or Vrbo listing you like.</p>
          </div>
          <div>
            <span className="step-num">2</span>
            <h3>Search</h3>
            <p>We look for the host&apos;s own booking page. We never open the Airbnb or Vrbo page ourselves.</p>
          </div>
          <div>
            <span className="step-num">3</span>
            <h3>Verify</h3>
            <p>You confirm the match. Verified homes show their direct link to everyone after that.</p>
          </div>
        </div>
      </section>
    </>
  );
}
