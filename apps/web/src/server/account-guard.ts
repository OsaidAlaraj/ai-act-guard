import { callerKey, createLimiter } from "./limit";

/** A request from this site's own pages only. */
export const fromThisSite = (request: Request) => {
  const site = request.headers.get("sec-fetch-site");
  return !site || site === "same-origin";
};

/** Links and saves per caller and hour, and mails per address and hour, so nobody is mail-bombed. */
const perCaller = createLimiter(20, 3_600_000);
const perAddress = createLimiter(3, 3_600_000);
export const mayMail = (request: Request, email: string) =>
  perCaller(callerKey(request)) && perAddress(email);
export const mayOpen = createLimiter(30, 900_000);
