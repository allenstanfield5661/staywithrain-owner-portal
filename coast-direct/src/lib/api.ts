import type { LookupWithTrace, SearchTestResponse, StatusResponse, VerifiedRecord } from "./apiTypes";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    throw new Error(
      res.status === 401 || res.status === 403
        ? "You are signed out. Reload the page and sign in again."
        : `The server did not answer as expected (code ${res.status}). Try again in a moment.`,
    );
  }
  const data = (await res.json()) as T & { error?: string; message?: string };
  if (!res.ok && !("kind" in (data as object)) && !("configured" in (data as object))) {
    throw new Error(data.error ?? data.message ?? "Something went wrong. Try again.");
  }
  return data;
}

export const api = {
  status: () => call<StatusResponse>("/api/status"),
  lookup: (body: { url: string; title?: string; town?: string }) =>
    call<LookupWithTrace>("/api/lookup", { method: "POST", body: JSON.stringify(body) }),
  searchTest: () => call<SearchTestResponse>("/api/search-test", { method: "POST", body: "{}" }),
  listings: () => call<{ listings: VerifiedRecord[] }>("/api/listings"),
  verify: (body: {
    url: string;
    directUrl: string;
    title: string;
    town?: string;
    notes?: string;
    method: "search-match" | "manual-review";
  }) => call<{ record: VerifiedRecord }>("/api/listings", { method: "POST", body: JSON.stringify(body) }),
  remove: (id: number) => call<{ removed: boolean }>(`/api/listings?id=${id}`, { method: "DELETE" }),
};
