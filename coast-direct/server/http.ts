export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "private, no-store" },
  });
}

export async function readJson(request: Request, maxBytes = 20_000): Promise<Record<string, unknown> | undefined> {
  const text = await request.text();
  if (text.length > maxBytes) return undefined;
  try {
    const value = JSON.parse(text) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

export function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Turns an unexpected failure into a JSON 500 so the page can show a readable message. */
export function guarded(handler: (request: Request) => Promise<Response>): (request: Request) => Promise<Response> {
  return async (request) => {
    try {
      return await handler(request);
    } catch (error) {
      console.error("request failed", error instanceof Error ? error.message : "unknown");
      return json({ error: "The server hit a problem. Try again in a moment." }, 500);
    }
  };
}
