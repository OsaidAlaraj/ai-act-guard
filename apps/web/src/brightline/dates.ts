const D = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const T = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const L = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
export const day = (d: string | number | Date) => D.format(new Date(d));
export const long = (d: string | number | Date) => L.format(new Date(d));
export const moment = (d: string | number | Date) =>
  `${D.format(new Date(d))}, ${T.format(new Date(d))} UTC`;
