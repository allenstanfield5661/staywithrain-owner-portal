import { useMemo, useState } from "react";
import {
  DIRECT_PRESETS,
  PLATFORM_PRESETS,
  VERIFICATION_FEE_PER_DOOR,
  calculateSavings,
  formatMoney,
} from "../lib/savings";

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="field">
      {label}
      <span className="input-wrap">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
        />
        {suffix ? <span className="suffix">{suffix}</span> : null}
      </span>
    </label>
  );
}

export function CalculatorPage() {
  const [nightlyRate, setNightlyRate] = useState(240);
  const [nightsPerStay, setNightsPerStay] = useState(3);
  const [bookingsPerYear, setBookingsPerYear] = useState(40);
  const [doors, setDoors] = useState(1);
  const [platformId, setPlatformId] = useState(PLATFORM_PRESETS[0].id);
  const [customPlatformPercent, setCustomPlatformPercent] = useState(15);
  const [directId, setDirectId] = useState(DIRECT_PRESETS[0].id);
  const [guestShare, setGuestShare] = useState(50);

  const platform = PLATFORM_PRESETS.find((p) => p.id === platformId)!;
  const direct = DIRECT_PRESETS.find((p) => p.id === directId)!;
  const platformPercent = platform.id === "custom" ? customPlatformPercent : platform.percent;

  const result = useMemo(
    () =>
      calculateSavings({
        nightlyRate,
        nightsPerStay,
        bookingsPerYear: bookingsPerYear * Math.max(1, doors),
        platformPercent,
        platformFlat: platform.flat,
        directPercent: direct.percent,
        directFlat: direct.flat,
        guestSharePercent: guestShare,
        doors,
      }),
    [nightlyRate, nightsPerStay, bookingsPerYear, doors, platformPercent, platform.flat, direct, guestShare],
  );

  const coverShare = result.feeAsShareOfOneBooking;

  return (
    <section className="content">
      <h1 className="page-title">Host savings calculator</h1>
      <p className="lede dark">
        See what one booking costs you on a platform and what it costs direct. Verification is{" "}
        {formatMoney(VERIFICATION_FEE_PER_DOOR)} per door per year.
      </p>

      <div className="calc-layout">
        <div className="card calc-inputs">
          <h2>Your numbers</h2>
          <div className="field-grid">
            <NumberField label="Average nightly rate" value={nightlyRate} onChange={setNightlyRate} suffix="USD" />
            <NumberField label="Nights per stay" value={nightsPerStay} onChange={setNightsPerStay} step={0.5} suffix="nights" />
            <NumberField label="Platform bookings per door, per year" value={bookingsPerYear} onChange={setBookingsPerYear} />
            <NumberField label="Doors (rentable units)" value={doors} onChange={setDoors} min={1} />
          </div>

          <label className="field">
            Platform fee you pay today
            <select value={platformId} onChange={(e) => setPlatformId(e.target.value)}>
              {PLATFORM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                  {p.id !== "custom" ? ` (${p.percent}%)` : ""}
                </option>
              ))}
            </select>
            <span className="muted small">{platform.note}</span>
          </label>
          {platform.id === "custom" && (
            <NumberField label="Your platform fee" value={customPlatformPercent} onChange={setCustomPlatformPercent} step={0.1} suffix="%" />
          )}

          <label className="field">
            How you would take direct payments
            <select value={directId} onChange={(e) => setDirectId(e.target.value)}>
              {DIRECT_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <span className="muted small">
              {direct.percent}% + {formatMoney(direct.flat)} per booking. {direct.note}
            </span>
          </label>

          <label className="field">
            Share of the savings you pass to the guest: <strong>{guestShare}%</strong>
            <input type="range" min={0} max={100} step={5} value={guestShare} onChange={(e) => setGuestShare(Number(e.target.value))} />
            <span className="muted small">You choose. Split it however you like.</span>
          </label>

          <p className="muted small">
            Fee defaults are estimates and platforms change them. Replace them with the figures on your own statements.
          </p>
        </div>

        <div className="calc-results">
          <div className="card result-card">
            <h2>Per booking</h2>
            <p className="muted small">A {formatMoney(result.bookingSubtotal)} stay</p>
            <dl className="breakdown">
              <div>
                <dt>Platform fee</dt>
                <dd>{formatMoney(result.platformFeePerBooking)}</dd>
              </div>
              <div>
                <dt>Direct payment cost</dt>
                <dd>{formatMoney(result.directFeePerBooking)}</dd>
              </div>
              <div className="total">
                <dt>Saved on one booking</dt>
                <dd>{formatMoney(result.savingPerBooking)}</dd>
              </div>
              <div>
                <dt>Guest discount ({guestShare}%)</dt>
                <dd>{formatMoney(result.guestDiscountPerBooking)}</dd>
              </div>
              <div>
                <dt>You keep</dt>
                <dd>{formatMoney(result.hostKeepsPerBooking)}</dd>
              </div>
            </dl>
          </div>

          <div className="card result-card highlight">
            <h2>Per year</h2>
            <dl className="breakdown">
              <div>
                <dt>Total saved on platform bookings moved direct</dt>
                <dd>{formatMoney(result.annualSaving)}</dd>
              </div>
              <div>
                <dt>
                  Verification ({doors} door{doors === 1 ? "" : "s"})
                </dt>
                <dd>-{formatMoney(result.annualVerification)}</dd>
              </div>
              <div className="total">
                <dt>Net, before the guest discount</dt>
                <dd>{formatMoney(result.annualNetSaving)}</dd>
              </div>
            </dl>
            <p className="pays-for-itself">
              {Number.isFinite(coverShare) ? (
                coverShare <= 1 ? (
                  <>
                    One booking moved direct pays for <strong>{Math.floor(1 / coverShare)} year{Math.floor(1 / coverShare) === 1 ? "" : "s"}</strong> of verification
                    at one door.
                  </>
                ) : (
                  <>
                    You would need about <strong>{Math.ceil(coverShare)} bookings</strong> moved direct to cover one door.
                  </>
                )
              ) : (
                "Adjust the numbers to see how quickly verification pays for itself."
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
