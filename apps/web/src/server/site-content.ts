// What a public page shows: the admin's saved words laid over the shipped ones.
import { siteStore } from "@aag/db";
import { overlay } from "../site/doc";
import { PAGES, type PageKey } from "../site/defaults";
import { database } from "./expert";

export async function loadPage<K extends PageKey>(key: K): Promise<(typeof PAGES)[K]> {
  const defaults = PAGES[key];
  // A page must always show, so a database that cannot be read means the shipped words.
  const saved = await database()
    .then((db) => siteStore(db).page(key))
    .catch(() => undefined);
  return overlay(defaults, saved?.doc);
}
