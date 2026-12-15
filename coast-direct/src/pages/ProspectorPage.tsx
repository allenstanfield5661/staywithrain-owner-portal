import { useEffect, useMemo, useState } from "react";
import { PILOT_PROSPECTS } from "../data/pilot";
import {
  DEFAULT_SETTINGS,
  estimateLead,
  groupByHost,
  leadPriority,
  pitchText,
  prospectsFromCsv,
  prospectsToCsv,
  type Prospect,
  type ProspectSettings,
  type ProspectStatus,
} from "../lib/prospects";
import { parseListingUrl } from "../lib/parseListingUrl";
import { formatMoney } from "../lib/savings";

const STORAGE_KEY = "coast-direct:prospector";

const STATUS_LABEL: Record<ProspectStatus, string> = {
  unchecked: "Not checked",
  matched: "Direct site found",
  possible: "Possible match",
  none: "No direct site",
  skip: "Skip",
};

interface Stored {
  prospects: Prospect[];
  settings: ProspectSettings;
}

function load(): Stored {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Stored>;
      return {
        prospects: parsed.prospects ?? [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      };
    }
  } catch {
    // Fall through to defaults when stored data is unreadable.
  }
  return { prospects: [], settings: DEFAULT_SETTINGS };
}

function searchLinks(p: Prospect): { label: string; href: string }[] {
  const base = `${p.title.replace(/\s*[-|]\s*(airbnb|vrbo).*$/i, "")} ${p.town}`.trim();
  const q = (extra: string) => encodeURIComponent(`"${base}" ${extra}`.trim());
  return [
    { label: "Search: book direct", href: `https://www.google.com/search?q=${q("book direct")}` },
    { label: "Search: name only", href: `https://www.google.com/search?q=${encodeURIComponent(base)}` },
  ];
}

function NumberInput({
  label,
  value,
  onChange,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="field">
      {label}
      <span className="input-wrap">
        <input type="number" min={0} step={step} value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
        {suffix ? <span className="suffix">{suffix}</span> : null}
      </span>
    </label>
  );
}

export function ProspectorPage() {
  const [{ prospects, settings }, setState] = useState<Stored>(load);
  const [importText, setImportText] = useState("");
  const [quickUrl, setQuickUrl] = useState("");
  const [quickTitle, setQuickTitle] = useState("");
  const [quickTown, setQuickTown] = useState("");
  const [filter, setFilter] = useState<"leads" | "all">("leads");
  const [openPitch, setOpenPitch] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ prospects, settings }));
  }, [prospects, settings]);

  const setProspects = (next: Prospect[]) => setState((s) => ({ ...s, prospects: next }));
  const setSettings = (patch: Partial<ProspectSettings>) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  const update = (id: string, patch: Partial<Prospect>) =>
    setProspects(prospects.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const groups = useMemo(() => groupByHost(prospects), [prospects]);
  const doorsFor = (p: Prospect) => groups.get((p.groupName ?? p.hostName ?? "").trim().toLowerCase())?.length ?? 1;

  const visible = useMemo(() => {
    const rows = filter === "leads" ? prospects.filter((p) => p.status === "none" || p.status === "possible") : prospects;
    return [...rows].sort((a, b) => leadPriority(b, settings) - leadPriority(a, settings));
  }, [prospects, settings, filter]);

  const counts = useMemo(
    () =>
      prospects.reduce<Record<ProspectStatus, number>>(
        (acc, p) => ({ ...acc, [p.status]: acc[p.status] + 1 }),
        { unchecked: 0, matched: 0, possible: 0, none: 0, skip: 0 },
      ),
    [prospects],
  );
  const checked = prospects.length - counts.unchecked - counts.skip;
  const leadTotal = prospects
    .filter((p) => p.status === "none")
    .reduce((sum, p) => sum + Math.max(0, estimateLead(p, settings).annualNet), 0);

  function addQuick(event: React.FormEvent) {
    event.preventDefault();
    const parsed = parseListingUrl(quickUrl);
    if (!parsed.ok) {
      setMessage("That link was not recognized. Paste the full Airbnb or Vrbo address.");
      return;
    }
    setMessage(null);
    setProspects([
      ...prospects,
      { id: `row-${Date.now().toString(36)}`, url: quickUrl.trim(), title: quickTitle.trim() || quickUrl.trim(), town: quickTown.trim(), status: "unchecked" },
    ]);
    setQuickUrl("");
    setQuickTitle("");
    setQuickTown("");
  }

  function runImport() {
    const rows = prospectsFromCsv(importText);
    if (rows.length === 0) {
      setMessage("No rows found. The first line must be a header such as: url,title,town,bedrooms,nightly_rate,host_name");
      return;
    }
    setMessage(`Added ${rows.length} listing${rows.length === 1 ? "" : "s"}.`);
    setProspects([...prospects, ...rows]);
    setImportText("");
  }

  function exportCsv() {
    const blob = new Blob([prospectsToCsv(prospects, settings)], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "coast-direct-prospects.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function copyPitch(p: Prospect) {
    await navigator.clipboard.writeText(pitchText(p, settings, doorsFor(p)));
    setCopied(p.id);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <section className="content wide">
      <p className="eyebrow dark">Internal tool</p>
      <h1 className="page-title">Direct-site prospecting</h1>
      <p className="lede dark">
        Check whether a listing has a direct booking site. Homes with none become leads for a direct booking page, with
        the savings worked out for the pitch. Data stays in this browser.
      </p>

      <div className="stat-row">
        <div className="card stat"><strong>{prospects.length}</strong><span>listings</span></div>
        <div className="card stat"><strong>{counts.matched}</strong><span>direct site found</span></div>
        <div className="card stat lead"><strong>{counts.none + counts.possible}</strong><span>leads</span></div>
        <div className="card stat"><strong>{checked > 0 ? Math.round((counts.matched / checked) * 100) : 0}%</strong><span>of checked have a direct site</span></div>
        <div className="card stat"><strong>{formatMoney(leadTotal)}</strong><span>est. yearly net across leads</span></div>
      </div>

      <div className="two-col">
        <div className="card">
          <h2>Add listings</h2>
          <form className="quick-add" onSubmit={addQuick}>
            <label className="field">
              Airbnb or Vrbo link
              <input type="text" required value={quickUrl} onChange={(e) => setQuickUrl(e.target.value)} placeholder="https://www.airbnb.com/rooms/..." />
            </label>
            <div className="field-grid">
              <label className="field">
                Listing title
                <input type="text" value={quickTitle} onChange={(e) => setQuickTitle(e.target.value)} placeholder="As shown on the listing" />
              </label>
              <label className="field">
                Town
                <input type="text" value={quickTown} onChange={(e) => setQuickTown(e.target.value)} placeholder="Ocean Springs" />
              </label>
            </div>
            <button className="button primary" type="submit">Add listing</button>
          </form>

          <details className="import">
            <summary>Import a CSV</summary>
            <p className="muted small">Columns: url, title, town, bedrooms, nightly_rate, host_name, group (extra columns are ignored).</p>
            <textarea rows={5} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder={"url,title,town,bedrooms,nightly_rate,host_name\nhttps://www.airbnb.com/rooms/123456789,Beach Cottage,Biloxi,2,190,Sample Host"} />
            <button className="button" type="button" onClick={runImport}>Add rows</button>
          </details>

          <div className="card-actions">
            <button className="button" type="button" onClick={() => setProspects([...prospects, ...PILOT_PROSPECTS.filter((r) => !prospects.some((p) => p.id === r.id))])}>
              Load pilot listings
            </button>
            <button className="button" type="button" onClick={exportCsv} disabled={prospects.length === 0}>Export CSV</button>
            <button className="button" type="button" onClick={() => { if (confirm("Remove every listing?")) setProspects([]); }} disabled={prospects.length === 0}>Clear all</button>
          </div>
          {message ? <p className="muted small" role="status">{message}</p> : null}
        </div>

        <div className="card">
          <h2>Pitch assumptions</h2>
          <div className="field-grid">
            <NumberInput label="Default nightly rate" value={settings.defaultNightlyRate} onChange={(v) => setSettings({ defaultNightlyRate: v })} suffix="USD" />
            <NumberInput label="Occupancy" value={settings.occupancyPercent} onChange={(v) => setSettings({ occupancyPercent: v })} suffix="%" />
            <NumberInput label="Nights per stay" value={settings.nightsPerStay} step={0.5} onChange={(v) => setSettings({ nightsPerStay: v })} />
            <NumberInput label="Bookings moved direct" value={settings.shareMovedDirectPercent} onChange={(v) => setSettings({ shareMovedDirectPercent: v })} suffix="%" />
            <NumberInput label="Platform fee" value={settings.platformPercent} step={0.1} onChange={(v) => setSettings({ platformPercent: v })} suffix="%" />
            <NumberInput label="Direct card fee" value={settings.directPercent} step={0.1} onChange={(v) => setSettings({ directPercent: v })} suffix="%" />
            <NumberInput label="Booking page, per door per year" value={settings.engineCostPerDoorPerYear} onChange={(v) => setSettings({ engineCostPerDoorPerYear: v })} suffix="USD" />
          </div>
          <p className="muted small">
            Savings equal platform fees minus direct card fees on the share of bookings you expect to move, less the $25
            verification and your booking page cost. Estimates only.
          </p>
        </div>
      </div>

      <div className="filters">
        <label className="check">
          <input type="radio" name="filter" checked={filter === "leads"} onChange={() => setFilter("leads")} /> Leads only
        </label>
        <label className="check">
          <input type="radio" name="filter" checked={filter === "all"} onChange={() => setFilter("all")} /> All listings
        </label>
        <span className="muted small">{visible.length} shown, best opportunity first</span>
      </div>

      {visible.length === 0 ? (
        <div className="notice">
          {prospects.length === 0
            ? "No listings yet. Add one above, or load the pilot listings to see how it works."
            : "No leads yet. Mark listings as No direct site as you check them."}
        </div>
      ) : (
        <div className="prospect-list">
          {visible.map((p) => {
            const e = estimateLead(p, settings);
            const doors = doorsFor(p);
            const isOpen = openPitch === p.id;
            return (
              <article key={p.id} className={`card prospect status-${p.status}`}>
                <div className="prospect-main">
                  <div>
                    <p className="town">{p.town || "Town not set"}{doors > 1 ? ` \u00b7 ${doors} homes with this host` : ""}</p>
                    <h3>{p.title}</h3>
                    <p className="small">
                      <a href={p.url} target="_blank" rel="noopener noreferrer">Open listing</a>
                      {searchLinks(p).map((l) => (
                        <span key={l.label}> &middot; <a href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a></span>
                      ))}
                    </p>
                    {p.notes ? <p className="muted small">{p.notes}</p> : null}
                  </div>
                  <div className="prospect-money">
                    <span className="muted small">Est. yearly net</span>
                    <strong>{formatMoney(e.annualNet)}</strong>
                    <span className="muted small">{formatMoney(e.platformFeesPerYear)} in platform fees</span>
                  </div>
                </div>

                <div className="prospect-controls">
                  <label className="field">
                    Status
                    <select value={p.status} onChange={(ev) => update(p.id, { status: ev.target.value as ProspectStatus })}>
                      {(Object.keys(STATUS_LABEL) as ProspectStatus[]).map((s) => (
                        <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field grow">
                    Direct booking page, if found
                    <input type="url" value={p.directUrl ?? ""} onChange={(ev) => update(p.id, { directUrl: ev.target.value || undefined })} placeholder="https://" />
                  </label>
                  <label className="field narrow">
                    Nightly rate
                    <input type="number" min={0} value={p.nightlyRate ?? ""} onChange={(ev) => update(p.id, { nightlyRate: ev.target.value ? Number(ev.target.value) : undefined })} placeholder={String(settings.defaultNightlyRate)} />
                  </label>
                  <label className="field">
                    Host or company
                    <input type="text" value={p.hostName ?? ""} onChange={(ev) => update(p.id, { hostName: ev.target.value || undefined })} />
                  </label>
                  <label className="field">
                    Same-owner group
                    <input type="text" value={p.groupName ?? ""} onChange={(ev) => update(p.id, { groupName: ev.target.value || undefined })} placeholder="Label shared by homes" />
                  </label>
                </div>

                <div className="card-actions">
                  <button className="button" type="button" onClick={() => setOpenPitch(isOpen ? null : p.id)}>
                    {isOpen ? "Hide pitch" : "Show pitch and savings"}
                  </button>
                  <button className="button" type="button" onClick={() => setProspects(prospects.filter((x) => x.id !== p.id))}>Remove</button>
                </div>

                {isOpen ? (
                  <div className="pitch">
                    <dl className="breakdown">
                      <div><dt>Bookings a year on platforms (estimate)</dt><dd>{Math.round(e.bookingsPerYear)}</dd></div>
                      <div><dt>Platform fees a year</dt><dd>{formatMoney(e.platformFeesPerYear)}</dd></div>
                      <div><dt>Saved if {settings.shareMovedDirectPercent}% move direct</dt><dd>{formatMoney(e.annualSaving)}</dd></div>
                      <div><dt>Verification and booking page</dt><dd>-{formatMoney(e.annualCosts)}</dd></div>
                      <div className="total"><dt>Net per year</dt><dd>{formatMoney(e.annualNet)}</dd></div>
                    </dl>
                    <textarea readOnly rows={11} value={pitchText(p, settings, doors)} aria-label="Draft message" />
                    <button className="button primary" type="button" onClick={() => copyPitch(p)}>
                      {copied === p.id ? "Copied" : "Copy message"}
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
