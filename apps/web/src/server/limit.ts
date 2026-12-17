// A sliding-window limit held in memory: enough for one server process.
/** Page and document readings one visitor may start in ten minutes. */
export const READINGS_PER_VISITOR = 20;
/** PDF reports one visitor may ask for in ten minutes. */
export const REPORTS_PER_VISITOR = 10;

export function createLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const held = new Map<string, number[]>();
  return (key: string): boolean => {
    const since = now() - windowMs;
    // Old keys are dropped, so a stream of new keys cannot grow the map for ever.
    if (held.size > 1_000) {
      for (const [k, times] of held) if (times.at(-1)! <= since) held.delete(k);
    }
    const times = (held.get(key) ?? []).filter((t) => t > since);
    if (times.length >= max) return false;
    held.set(key, [...times, now()]);
    return true;
  };
}

/**
 * Who is calling, taken only from a header the host's own proxy overwrites
 * (AAG_TRUSTED_IP_HEADER). Without one, all callers share a bucket: a header anyone can set would
 * give each caller as many buckets as they like.
 */
export function callerKey(request: Request, header = process.env.AAG_TRUSTED_IP_HEADER): string {
  return (header && request.headers.get(header)?.split(",").at(-1)?.trim()) || "everyone";
}

/** Failed sign-ins are counted per email and caller together, so no stranger locks an expert out. */
export const signInKey = (email: string, request: Request) =>
  `sign-in:${email}:${callerKey(request)}`;

/** Said once at start: without the header one visitor's use counts against everyone. */
export function warnIfSharedLimit(
  env: Readonly<Record<string, string | undefined>> = process.env,
  warn: (message: string) => void = console.warn,
) {
  if (env.NODE_ENV !== "production" || env.AAG_TRUSTED_IP_HEADER) return;
  warn(
    "WARNING: AAG_TRUSTED_IP_HEADER is not set, so ALL visitors share one rate limit. Set it to the header your host overwrites (x-real-ip on Vercel).",
  );
}
