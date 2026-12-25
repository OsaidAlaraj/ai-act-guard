// The order every help route checks in: this site's own page, the kind of body, then who is
// calling. A request that fails one gets the same short answer whatever the case is.
import { contentTypeIs, customer, expert, sameSiteOnly } from "./help";

export const JSON_BODY = "application/json";
export const BYTES_BODY = "application/octet-stream";

type Who = "customer" | "expert";
/** `type` is the body the route takes; null for a route with no body (GET, DELETE). */
export async function authorize<W extends Who>(
  request: Request,
  who: W,
  type: typeof JSON_BODY | typeof BYTES_BODY | null,
  { reads = false }: { reads?: boolean } = {},
): Promise<
  | { response: Response }
  | (W extends "customer"
      ? { customer: NonNullable<Awaited<ReturnType<typeof customer>>> }
      : { expert: NonNullable<Awaited<ReturnType<typeof expert>>> })
> {
  // Reading with a link (a download) may start from a typed address; changing something may not.
  if (!reads && !sameSiteOnly(request)) return { response: new Response(null, { status: 403 }) };
  if (type && !contentTypeIs(request, type))
    return { response: new Response(null, { status: 415 }) };
  if (who === "customer") {
    const found = await customer();
    return (
      found ? { customer: found } : { response: new Response(null, { status: 401 }) }
    ) as never;
  }
  const found = await expert();
  return (found ? { expert: found } : { response: new Response(null, { status: 401 }) }) as never;
}

export type Params = { params: Promise<{ id: string; fileId?: string }> };

/** The text of a JSON body's one field, or nothing. */
export function fieldOf(body: string | undefined, name: string): string | undefined {
  if (body === undefined) return undefined;
  try {
    const value = (JSON.parse(body) as Record<string, unknown>)[name];
    return typeof value === "string" ? value : undefined;
  } catch {
    return undefined;
  }
}

/** What an add to a case answers: one status code per outcome the store names. */
export const ADD_STATUS = {
  ok: 201,
  "not-found": 404,
  invalid: 400,
  full: 409,
  "site-full": 503,
  closed: 409,
} as const;
