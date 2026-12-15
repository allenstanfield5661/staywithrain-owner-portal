import { useState } from "react";
import { api } from "../lib/api";
import type { VerifiedRecord } from "../lib/apiTypes";

interface Props {
  listingUrl: string;
  defaultTitle?: string;
  defaultTown?: string;
  defaultDirectUrl?: string;
  method: "search-match" | "manual-review";
  heading: string;
  buttonLabel?: string;
  onVerified: (record: VerifiedRecord) => void;
}

export function VerifyForm({
  listingUrl,
  defaultTitle = "",
  defaultTown = "",
  defaultDirectUrl = "",
  method,
  heading,
  buttonLabel = "Mark as verified",
  onVerified,
}: Props) {
  const [title, setTitle] = useState(defaultTitle);
  const [town, setTown] = useState(defaultTown);
  const [directUrl, setDirectUrl] = useState(defaultDirectUrl);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { record } = await api.verify({ url: listingUrl, directUrl, title, town, notes, method });
      onVerified(record);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="verify-form" onSubmit={submit}>
      <h4>{heading}</h4>
      <div className="field-grid">
        <label className="field">
          Listing title
          <input type="text" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          Town
          <input type="text" maxLength={80} value={town} onChange={(e) => setTown(e.target.value)} placeholder="Ocean Springs" />
        </label>
      </div>
      <label className="field">
        Host&apos;s own booking page
        <input type="url" required value={directUrl} onChange={(e) => setDirectUrl(e.target.value)} placeholder="https://" />
      </label>
      <label className="field">
        Notes (optional)
        <input type="text" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How you confirmed it is the same home" />
      </label>
      {error ? (
        <div className="notice error" role="alert">
          {error}
        </div>
      ) : null}
      <button className="button primary" type="submit" disabled={busy}>
        {busy ? "Saving..." : buttonLabel}
      </button>
    </form>
  );
}
