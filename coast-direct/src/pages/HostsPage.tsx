import { useState } from "react";
import { TOWNS } from "../data/listings";
import { verificationCode } from "../lib/lookup";
import { parseListingUrl } from "../lib/parseListingUrl";
import { VERIFICATION_FEE_PER_DOOR, formatMoney } from "../lib/savings";

const STORAGE_KEY = "coast-direct:claims";

export function HostsPage() {
  const [platformUrl, setPlatformUrl] = useState("");
  const [directUrl, setDirectUrl] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [town, setTown] = useState<string>(TOWNS[0]);
  const [doors, setDoors] = useState(1);
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = parseListingUrl(platformUrl);
    if (!parsed.ok) {
      setError("Paste the full Airbnb or Vrbo link for the home you manage.");
      setCode(null);
      return;
    }
    setError(null);
    const reference = parsed.id ?? parsed.slug;
    const nextCode = verificationCode(`${parsed.platform}:${reference}`);
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown[];
    existing.push({ name, email, town, doors, platformUrl, directUrl, code: nextCode, at: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    setCode(nextCode);
  }

  return (
    <section className="content">
      <h1 className="page-title">List your home and earn trust</h1>
      <p className="lede dark">
        Guests who find you on Airbnb or Vrbo can see your direct booking page, and they can see that you are a real,
        local host. Listing is free. Verification is {formatMoney(VERIFICATION_FEE_PER_DOOR)} per door per year.
      </p>

      <div className="tiers">
        <div className="card tier">
          <h3>Free listing</h3>
          <p className="price">$0</p>
          <ul>
            <li>Show up in Gulf Coast browsing</li>
            <li>Receive claim requests from guests</li>
            <li>Use the savings calculator</li>
          </ul>
        </div>
        <div className="card tier featured">
          <h3>Verified host</h3>
          <p className="price">
            {formatMoney(VERIFICATION_FEE_PER_DOOR)} <small>per door, per year</small>
          </p>
          <ul>
            <li>Ownership check and a verified badge</li>
            <li>Your direct booking link shown when guests paste your Airbnb or Vrbo link</li>
            <li>Price comparison next to the platform rate</li>
            <li>Direct-stay reviews shown alongside platform ratings</li>
          </ul>
          <p className="muted small">A door is one rentable unit, such as one house or one condo.</p>
        </div>
        <div className="card tier">
          <h3>Property managers</h3>
          <p className="price">
            {formatMoney(VERIFICATION_FEE_PER_DOOR)} <small>per door, per year</small>
          </p>
          <ul>
            <li>Add every door in one batch</li>
            <li>One invoice and one renewal date for the whole portfolio</li>
            <li>Same rules for every host, including the owner of Coast Direct</li>
          </ul>
        </div>
      </div>

      <div className="how">
        <h2>How verification works</h2>
        <ol>
          <li>Paste your Airbnb or Vrbo link and your direct booking page.</li>
          <li>We give you a one-time code. Put it in your listing description for a day, or connect your PMS.</li>
          <li>We confirm the code and that your direct page is yours, then switch on your verified badge.</li>
          <li>Remove the code afterward. The badge stays for the year.</li>
        </ol>
      </div>

      <div className="card claim">
        <h2>Claim a home</h2>
        <form onSubmit={submit}>
          <div className="field-grid">
            <label className="field">
              Your name or company
              <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">
              Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="field">
              Town
              <select value={town} onChange={(e) => setTown(e.target.value)}>
                {TOWNS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Number of doors
              <input type="number" min={1} value={doors} onChange={(e) => setDoors(Math.max(1, Number(e.target.value) || 1))} />
            </label>
          </div>
          <label className="field">
            Airbnb or Vrbo link
            <input type="text" required value={platformUrl} onChange={(e) => setPlatformUrl(e.target.value)} placeholder="https://www.airbnb.com/rooms/..." />
          </label>
          <label className="field">
            Your direct booking page
            <input type="url" required value={directUrl} onChange={(e) => setDirectUrl(e.target.value)} placeholder="https://" />
          </label>
          {error ? (
            <div className="notice error" role="alert">
              {error}
            </div>
          ) : null}
          <button className="button primary large" type="submit">
            Get my verification code
          </button>
        </form>

        {code ? (
          <div className="notice success" role="status">
            <p>
              Your demo code is <strong className="code">{code}</strong>.
            </p>
            <p className="small">
              In this preview nothing is sent or charged, and the request is saved on this device only. On the live site
              you would add this code to your listing description and we would confirm it before the badge turns on.
              Total for {doors} door{doors === 1 ? "" : "s"}: {formatMoney(VERIFICATION_FEE_PER_DOOR * doors)} per year.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
