import type { VerificationStatus } from "../data/listings";

export function VerifiedBadge({ status }: { status: VerificationStatus }) {
  if (status === "verified") {
    return (
      <span className="badge verified" title="Ownership and direct booking link confirmed">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Verified host
      </span>
    );
  }
  return <span className="badge pending">Not verified yet</span>;
}
