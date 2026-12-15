import { calculateSavings, VERIFICATION_FEE_PER_DOOR, formatMoney } from "./savings";
import { safeHttpUrl } from "./url";

export type ProspectStatus = "unchecked" | "matched" | "possible" | "none" | "skip";

export interface Prospect {
  id: string;
  url: string;
  title: string;
  town: string;
  bedrooms?: number;
  nightlyRate?: number;
  hostName?: string;
  /** Groups homes that may share one operator. Used for counting doors, never shown in messages. */
  groupName?: string;
  status: ProspectStatus;
  directUrl?: string;
  notes?: string;
}

export interface ProspectSettings {
  defaultNightlyRate: number;
  nightsPerStay: number;
  occupancyPercent: number;
  platformPercent: number;
  directPercent: number;
  directFlat: number;
  shareMovedDirectPercent: number;
  engineCostPerDoorPerYear: number;
}

export const DEFAULT_SETTINGS: ProspectSettings = {
  defaultNightlyRate: 220,
  nightsPerStay: 3,
  occupancyPercent: 55,
  platformPercent: 15.5,
  directPercent: 2.9,
  directFlat: 0.3,
  shareMovedDirectPercent: 30,
  engineCostPerDoorPerYear: 0,
};

export interface LeadEstimate {
  nightlyRate: number;
  bookingsPerYear: number;
  platformFeesPerYear: number;
  bookingsMovedDirect: number;
  savingPerBooking: number;
  annualSaving: number;
  annualCosts: number;
  annualNet: number;
}

export function estimateLead(prospect: Prospect, settings: ProspectSettings): LeadEstimate {
  const nightlyRate = prospect.nightlyRate && prospect.nightlyRate > 0 ? prospect.nightlyRate : settings.defaultNightlyRate;
  const nightsPerYear = 365 * (Math.min(100, Math.max(0, settings.occupancyPercent)) / 100);
  const nightsPerStay = Math.max(1, settings.nightsPerStay);
  const bookingsPerYear = nightsPerYear / nightsPerStay;
  const bookingsMovedDirect = bookingsPerYear * (Math.min(100, Math.max(0, settings.shareMovedDirectPercent)) / 100);

  const result = calculateSavings({
    nightlyRate,
    nightsPerStay,
    bookingsPerYear: bookingsMovedDirect,
    platformPercent: settings.platformPercent,
    platformFlat: 0,
    directPercent: settings.directPercent,
    directFlat: settings.directFlat,
    guestSharePercent: 0,
    doors: 1,
  });

  const annualCosts = VERIFICATION_FEE_PER_DOOR + settings.engineCostPerDoorPerYear;
  return {
    nightlyRate,
    bookingsPerYear,
    platformFeesPerYear: result.platformFeePerBooking * bookingsPerYear,
    bookingsMovedDirect,
    savingPerBooking: result.savingPerBooking,
    annualSaving: result.annualSaving,
    annualCosts,
    annualNet: result.annualSaving - annualCosts,
  };
}

export function leadPriority(prospect: Prospect, settings: ProspectSettings): number {
  return estimateLead(prospect, settings).annualNet;
}

export function groupByHost(prospects: Prospect[]): Map<string, Prospect[]> {
  const groups = new Map<string, Prospect[]>();
  for (const p of prospects) {
    const key = (p.groupName ?? p.hostName ?? "").trim().toLowerCase();
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return groups;
}

export function pitchText(prospect: Prospect, settings: ProspectSettings, hostDoors = 1): string {
  const e = estimateLead(prospect, settings);
  const doors = Math.max(1, hostDoors);
  const lines = [
    `Hi${prospect.hostName ? ` ${prospect.hostName}` : ""},`,
    "",
    `I came across "${prospect.title}" and could not find a direct booking page for it. Guests who find you on Airbnb or Vrbo are paying the platform roughly ${settings.platformPercent}% on each booking.`,
    "",
    `A rough estimate for this home at about ${formatMoney(e.nightlyRate)} a night and ${settings.occupancyPercent}% occupancy: if ${settings.shareMovedDirectPercent}% of bookings came direct, that is about ${formatMoney(e.annualSaving)} a year in fees you would keep, and about ${formatMoney(e.annualNet)} after the cost of verification and a booking page.`,
  ];
  if (doors > 1) {
    lines.push("", `If you run ${doors} homes, the numbers add up across all of them.`);
  }
  lines.push(
    "",
    "I can set up a direct booking page for you and list it on Coast Direct, a free Gulf Coast directory that shows guests your direct link when they paste your Airbnb or Vrbo link. These are estimates, not promises. Happy to run the numbers on your real statements if you share them.",
  );
  return lines.join("\n");
}

const COLUMN_ALIASES: Record<string, keyof Prospect | "nightly_rate"> = {
  url: "url",
  link: "url",
  listing_url: "url",
  title: "title",
  name: "title",
  town: "town",
  city: "town",
  bedrooms: "bedrooms",
  beds: "bedrooms",
  nightly_rate: "nightlyRate",
  rate: "nightlyRate",
  host: "hostName",
  host_name: "hostName",
  group: "groupName",
  group_name: "groupName",
  status: "status",
  direct_url: "directUrl",
  notes: "notes",
};

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

const VALID_STATUS: ProspectStatus[] = ["unchecked", "matched", "possible", "none", "skip"];

export function prospectsFromCsv(text: string): Prospect[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const mapped = headers.map((h) => COLUMN_ALIASES[h]);
  const out: Prospect[] = [];

  rows.slice(1).forEach((cells, index) => {
    const draft: Record<string, string> = {};
    mapped.forEach((key, col) => {
      if (key && cells[col] !== undefined) draft[key] = cells[col].trim();
    });
    if (!draft.url && !draft.title) return;
    const status = VALID_STATUS.includes(draft.status as ProspectStatus) ? (draft.status as ProspectStatus) : "unchecked";
    out.push({
      id: `row-${Date.now().toString(36)}-${index}`,
      url: safeHttpUrl(draft.url) ?? "",
      title: draft.title || draft.url || "Untitled listing",
      town: draft.town ?? "",
      bedrooms: draft.bedrooms ? Number(draft.bedrooms) || undefined : undefined,
      nightlyRate: draft.nightlyRate ? Number(draft.nightlyRate) || undefined : undefined,
      hostName: draft.hostName || undefined,
      groupName: draft.groupName || undefined,
      status,
      directUrl: safeHttpUrl(draft.directUrl),
      notes: draft.notes || undefined,
    });
  });
  return out;
}

function csvCell(value: string | number | undefined): string {
  const text = value === undefined ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function prospectsToCsv(prospects: Prospect[], settings: ProspectSettings): string {
  const header = [
    "url", "title", "town", "bedrooms", "nightly_rate", "host_name", "group", "status", "direct_url", "notes",
    "est_annual_platform_fees", "est_annual_saving", "est_annual_net",
  ];
  const lines = prospects.map((p) => {
    const e = estimateLead(p, settings);
    return [
      p.url, p.title, p.town, p.bedrooms, p.nightlyRate, p.hostName, p.groupName, p.status, p.directUrl, p.notes,
      Math.round(e.platformFeesPerYear), Math.round(e.annualSaving), Math.round(e.annualNet),
    ]
      .map(csvCell)
      .join(",");
  });
  return [header.join(","), ...lines].join("\n");
}
