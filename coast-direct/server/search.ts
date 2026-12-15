import type { Candidate } from "../src/lib/directMatch";
import type { SearchFn } from "../src/lib/finder";

const TIMEOUT_MS = 9000;

/** Strips quotes, a pasted "NAME=" prefix, "Bearer ", and any spaces or line breaks that ride along with a copied key. */
export function cleanKey(raw: string | undefined, name: string): string {
  let value = (raw ?? "").trim();
  const prefix = new RegExp(`^(?:export\\s+)?${name}\\s*[=:]\\s*`, "i");
  value = value.replace(prefix, "").replace(/^bearer\s+/i, "");
  value = value.replace(/^["'`\u201c\u2018]+|["'`\u201d\u2019]+$/g, "");
  return value.replace(/\s+/g, "");
}

async function failure(res: Response): Promise<Error> {
  let detail = "";
  try {
    const body = (await res.text()).slice(0, 300);
    try {
      const parsed = JSON.parse(body) as { message?: unknown; error?: unknown };
      detail = String(parsed.message ?? parsed.error ?? "");
    } catch {
      detail = body;
    }
  } catch {
    detail = "";
  }
  detail = detail.replace(/\s+/g, " ").trim().slice(0, 80);
  return new Error(detail ? `Search request failed (${res.status}: ${detail})` : `Search request failed (${res.status})`);
}

export function searchProvider(): "serper" | "brave" | null {
  if (cleanKey(process.env.SERPER_API_KEY, "SERPER_API_KEY")) return "serper";
  if (cleanKey(process.env.BRAVE_API_KEY, "BRAVE_API_KEY")) return "brave";
  return null;
}

export function getSearch(): SearchFn | null {
  const provider = searchProvider();

  if (provider === "serper") {
    const key = cleanKey(process.env.SERPER_API_KEY, "SERPER_API_KEY");
    return async (query) => {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-KEY": key },
        body: JSON.stringify({ q: query, num: 10, gl: "us" }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw await failure(res);
      const json = (await res.json()) as { organic?: { title?: string; link?: string; snippet?: string }[] };
      return (json.organic ?? [])
        .filter((r) => r.link)
        .map<Candidate>((r) => ({ title: r.title ?? "", url: r.link!, snippet: r.snippet }));
    };
  }

  if (provider === "brave") {
    const key = cleanKey(process.env.BRAVE_API_KEY, "BRAVE_API_KEY");
    return async (query) => {
      const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10&country=us`;
      const res = await fetch(url, {
        headers: { Accept: "application/json", "X-Subscription-Token": key },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw await failure(res);
      const json = (await res.json()) as { web?: { results?: { title?: string; url?: string; description?: string }[] } };
      return (json.web?.results ?? [])
        .filter((r) => r.url)
        .map<Candidate>((r) => ({ title: r.title ?? "", url: r.url!, snippet: r.description }));
    };
  }

  return null;
}
