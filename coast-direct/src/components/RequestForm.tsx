import { useState } from "react";

interface Props {
  reference: string;
  platformName: string;
  heading: string;
}

const STORAGE_KEY = "coast-direct:requests";

export function RequestForm({ reference, platformName, heading }: Props) {
  const [email, setEmail] = useState("");
  const [directLink, setDirectLink] = useState("");
  const [saved, setSaved] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown[];
    existing.push({ email, directLink, reference, platform: platformName, at: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
    setSaved(true);
  }

  if (saved) {
    return (
      <div className="notice success" role="status">
        Thanks. In this preview the request is saved on this device only. When the live site launches, requests will
        reach the host and you will get an email when a verified direct link is added.
      </div>
    );
  }

  return (
    <form className="request-form" onSubmit={submit}>
      <h4>{heading}</h4>
      <label>
        Your email
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </label>
      <label>
        Know the host&apos;s own booking site? (optional)
        <input type="url" value={directLink} onChange={(e) => setDirectLink(e.target.value)} placeholder="https://" />
      </label>
      <button className="button primary" type="submit">
        Notify me when it is verified
      </button>
      <p className="muted small">We never contact the host with your email. Listing reference: {platformName} {reference}.</p>
    </form>
  );
}
