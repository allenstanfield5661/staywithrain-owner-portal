import type { Candidate } from "../src/lib/directMatch";
import type { SearchFn } from "../src/lib/finder";

const TIMEOUT_MS = 9000;

export function searchProvider(): "serper" | "brave" | null {
  if (process.env.SERPER_API_KEY?.trim()) return "serper";
  if (process.env.BRAVE_API_KEY?.trim()) return "brave";
  return null;
}

export function getSearch(): SearchFn | null {
  const provider = searchProvider();

  if (provider === "serper") {
    const key = process.env.SERPER_API_KEY!.trim();
    return async (query) => {
      const res = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-KEY": key },
        body: JSON.stringify({ q: query, num: 10, gl: "us" }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`Search request failed (${res.status})`);
      const json = (await res.json()) as { organic?: { title?: string; link?: string; snippet?: string }[] };
      return (json.organic ?? [])
        .filter((r) => r.link)
        .map<Candidate>((r) => ({ title: r.title ?? "", url: r.link!, snippet: r.snippet }));
    };
  }

  if (provider === "brave") {
    const key = process.env.BRAVE_API_KEY!.trim();
    return async (query) => {
      const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=10&country=us`;
      const res = await fetch(url, {
        headers: { Accept: "application/json", "X-Subscription-Token": key },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`Search request failed (${res.status})`);
      const json = (await res.json()) as { web?: { results?: { title?: string; url?: string; description?: string }[] } };
      return (json.web?.results ?? [])
        .filter((r) => r.url)
        .map<Candidate>((r) => ({ title: r.title ?? "", url: r.url!, snippet: r.description }));
    };
  }

  return null;
}
