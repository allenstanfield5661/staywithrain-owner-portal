import { useMemo, useState } from "react";
import { PropertyCard } from "../components/PropertyCard";
import { PROPERTIES, TOWNS } from "../data/listings";

export function BrowsePage() {
  const [town, setTown] = useState<string>("All");
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const properties = useMemo(
    () =>
      PROPERTIES.filter((p) => (town === "All" ? true : p.town === town)).filter((p) =>
        verifiedOnly ? p.verification.status === "verified" : true,
      ),
    [town, verifiedOnly],
  );

  return (
    <section className="content">
      <h1 className="page-title">Browse Gulf Coast stays</h1>
      <p className="lede dark">Verified hosts show a direct booking link and a price comparison.</p>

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
        <label className="check">
          <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)} />
          Verified hosts only
        </label>
        <span className="muted small">
          {properties.length} stay{properties.length === 1 ? "" : "s"}
        </span>
      </div>

      {properties.length === 0 ? (
        <div className="notice">No homes match that filter yet.</div>
      ) : (
        <div className="grid">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </section>
  );
}
