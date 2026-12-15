import { DEFAULT_SETTINGS, type Prospect, type ProspectSettings } from "./prospects";

export const PROSPECT_STORAGE_KEY = "coast-direct:prospector";

export interface StoredProspects {
  prospects: Prospect[];
  settings: ProspectSettings;
}

export function loadProspects(): StoredProspects {
  try {
    const raw = localStorage.getItem(PROSPECT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredProspects>;
      return { prospects: parsed.prospects ?? [], settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) } };
    }
  } catch {
    // Unreadable saved data falls back to an empty list.
  }
  return { prospects: [], settings: DEFAULT_SETTINGS };
}

/** Adds a listing to the internal prospect list unless the same link is already there. */
export function appendProspect(prospect: Prospect): boolean {
  const stored = loadProspects();
  if (stored.prospects.some((p) => p.url === prospect.url)) return false;
  localStorage.setItem(
    PROSPECT_STORAGE_KEY,
    JSON.stringify({ ...stored, prospects: [...stored.prospects, prospect] }),
  );
  return true;
}
