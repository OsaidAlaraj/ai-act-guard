import { callerKey, createLimiter } from "./limit";

/** A request from this site's own pages only. */
export const fromThisSite = (request: Request) => {
  const site = request.headers.get("sec-fetch-site");
  return !site || site === "same-origin";
};

/** Links and saves per caller and hour, and mails per address and hour, so nobody is mail-bombed. */
const perCaller = createLimiter(20, 3_600_000);
const perAddress = createLimiter(3, 3_600_000);
/** All mails together, under the free plan's 300 a day, so no one can use the allowance up quickly. */
const everyone = createLimiter(250, 86_400_000);

/** One inbox, however it is written: "a+tag@x" and "a@x" are counted as the same. */
export const inbox = (email: string) => email.replace(/\+[^@]*@/, "@");

/** One more mail against the site-wide daily allowance (reply mails use it too). */
export const mayMailToday = () => everyone("all");

export const mayMail = (request: Request, email: string) =>
  perCaller(callerKey(request)) && perAddress(inbox(email)) && everyone("all");
export const mayOpen = createLimiter(60, 900_000);

/** Changes to the tools list per caller, so a loop cannot fill the database. */
export const mayEditTools = createLimiter(120, 900_000);

/** To-do edits per caller: a person ticking through a list makes many small saves. */
export const mayEdit = createLimiter(300, 900_000);
