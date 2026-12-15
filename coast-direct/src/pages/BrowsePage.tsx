import { useEffect, useMemo, useState } from "react";
import { VerifiedBadge } from "../components/VerifiedBadge";
import { TOWNS } from "../data/towns";
import { api } from "../lib/api";
import type { VerifiedRecord } from "../lib/apiTypes";
import { platformLabel } from "../lib/lookup";
import { safeHttpUrl } from "../lib/url";

function Card({ record }: { record: VerifiedRecord }) {
  const direct = safeHttpUrl(record.directUrl);
  const platformUrl = safeHttpUrl(record.listingUrl);
  return (
    <article className="card property-card">
      <div className="property-top">
        <p className="town">{record.town || "Gulf Coast"}</p>
        <VerifiedBadge status="verified" />
      </div>
      <h3>{record.title}</h3>
      <p className="muted small">
        Verified {new Date(record.verifiedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
      </p>
      <div className="card-actions">
        {direct ? (
          <a className="button primary" href={direct} target="_blank" rel="noopener noreferrer">
            Go to direct booking
          </a>
        ) : null}
        {platformUrl ? (
          <a className="button" href={platformUrl} target="_blank" rel="noopener noreferrer">
            {platformLabel(record.platform)} listing
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function BrowsePage() {
  const [records, setRecords] = useState<VerifiedRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [town, setTown] = useState("All");

  useEffect(() => {
    api
      .listings()
      .then((r) => setRecords(r.listings))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load homes."));
  }, []);

  const shown = useMemo(
    () => (records ?? []).filter((r) => town === "All" || r.town.toLowerCase() === town.toLowerCase()),
    [records, town],
  );

  return (
    <section className="content">
      <h1 className="page-title">Verified Gulf Coast stays</h1>
      <p className="lede dark">Homes whose direct booking page has been confirmed. They appear here as you verify them.</p>

      <div className="filters">
        <label>
          Town
          <select value={town} onChange={(e) => setTown(e.target.value)}>
            <option>All</option>
            {TOWNS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        {records ? (
          <span className="muted small">
            {shown.length} home{shown.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>

      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : records === null ? (
        <div className="notice">Loading homes...</div>
      ) : shown.length === 0 ? (
        <div className="notice">
          {records.length === 0 ? (
            <>
              No homes are verified yet. Look one up on <a href="#/find">Find direct</a> and verify it, and it will
              show up here.
            </>
          ) : (
            "No verified homes in that town yet."
          )}
        </div>
      ) : (
        <div className="grid">
          {shown.map((record) => (
            <Card key={record.id} record={record} />
          ))}
        </div>
      )}
    </section>
  );
}
