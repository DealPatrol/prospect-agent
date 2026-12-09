type LimitResult = { ok: true } | { ok: false; retryAfter: number };

const hits = new Map<string, number[]>();

const AI_LIMIT = 15;
const AI_WINDOW_MS = 10 * 60 * 1000;
const FETCH_LIMIT = 20;
const FETCH_WINDOW_MS = 10 * 60 * 1000;

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): LimitResult {
  const fresh = (hits.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (fresh.length >= limit) {
    hits.set(key, fresh);
    const retryAfter = Math.max(1, Math.ceil((windowMs - (now - fresh[0])) / 1000));
    return { ok: false, retryAfter };
  }
  fresh.push(now);
  hits.set(key, fresh);
  if (hits.size > 2000) {
    const oldest = hits.keys().next().value;
    if (oldest) hits.delete(oldest);
  }
  return { ok: true };
}

export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 80);
  return request.headers.get("x-real-ip")?.trim().slice(0, 80) || "unknown";
}

function enforce(request: Request, bucket: string, limit: number, windowMs: number): Response | null {
  const result = rateLimit(`${bucket}:${clientAddress(request)}`, limit, windowMs);
  if (result.ok) return null;
  return Response.json(
    { error: `Too many requests. Try again in ${result.retryAfter} seconds.` },
    {
      status: 429,
      headers: {
        "cache-control": "no-store",
        "retry-after": String(result.retryAfter),
      },
    },
  );
}

/** Shared budget for every route that calls the AI Gateway. */
export function enforceAiLimit(request: Request): Response | null {
  return enforce(request, "ai", AI_LIMIT, AI_WINDOW_MS);
}

/** Budget for routes that fetch a public URL the user supplied. */
export function enforceFetchLimit(request: Request): Response | null {
  return enforce(request, "fetch", FETCH_LIMIT, FETCH_WINDOW_MS);
}
