import type { Property } from "../data/listings";
import { formatMoney } from "../lib/savings";
import { VerifiedBadge } from "./VerifiedBadge";

function lowestPlatformRate(property: Property): number | undefined {
  const rates = [property.airbnb?.nightlyFrom, property.vrbo?.nightlyFrom].filter(
    (r): r is number => typeof r === "number",
  );
  return rates.length ? Math.min(...rates) : undefined;
}

export function PropertyCard({ property }: { property: Property }) {
  const platformRate = lowestPlatformRate(property);
  const directRate = property.direct?.nightlyFrom;
  const isVerified = property.verification.status === "verified" && directRate !== undefined;
  const saving =
    isVerified && platformRate && directRate && platformRate > directRate
      ? Math.round(((platformRate - directRate) / platformRate) * 100)
      : 0;

  return (
    <article className="card property-card">
      <div className="property-top">
        <p className="town">{property.town}</p>
        <VerifiedBadge status={property.verification.status} />
      </div>
      <h3>{property.name}</h3>
      <p className="muted">
        {property.bedrooms} bedroom{property.bedrooms === 1 ? "" : "s"} &middot; sleeps {property.sleeps}
      </p>
      <p>{property.blurb}</p>

      <dl className="rates">
        {property.airbnb && (
          <div>
            <dt>Airbnb</dt>
            <dd>
              from {formatMoney(property.airbnb.nightlyFrom)}
              {property.airbnb.reviews ? <span className="muted"> &middot; {property.airbnb.rating} ({property.airbnb.reviews})</span> : null}
            </dd>
          </div>
        )}
        {property.vrbo && (
          <div>
            <dt>Vrbo</dt>
            <dd>
              from {formatMoney(property.vrbo.nightlyFrom)}
              {property.vrbo.reviews ? <span className="muted"> &middot; {property.vrbo.rating} ({property.vrbo.reviews})</span> : null}
            </dd>
          </div>
        )}
        {isVerified && property.direct ? (
          <div className="direct-rate">
            <dt>Direct</dt>
            <dd>
              from {formatMoney(property.direct.nightlyFrom)}
              {saving > 0 ? <span className="save-pill">about {saving}% less</span> : null}
            </dd>
          </div>
        ) : (
          <div>
            <dt>Direct</dt>
            <dd className="muted">Not verified yet</dd>
          </div>
        )}
      </dl>

      <div className="card-actions">
        {isVerified && property.direct ? (
          <a className="button primary" href={property.direct.url} target="_blank" rel="noopener noreferrer">
            Go to direct booking
          </a>
        ) : (
          <a className="button" href="#/hosts">
            Is this your home? Claim it
          </a>
        )}
      </div>
      <p className="host-line muted">
        Hosted by {property.host.name} &middot; on the coast since {property.host.since}
      </p>
    </article>
  );
}
