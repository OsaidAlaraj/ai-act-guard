// Reads a PDF's text off the main thread: a hostile file can cost seconds of CPU and a lot of
// memory, and only a separate thread can be stopped while it works.
import { parentPort, workerData } from "node:worker_threads";
import { getDocumentProxy } from "unpdf";

const { data, maxPages, enough } = workerData;
const document = await getDocumentProxy(data);
if (document.numPages > maxPages) {
  parentPort.postMessage({ tooLarge: true });
} else {
  let text = "";
  // Only the start of a text is ever read, so later pages are not parsed at all.
  for (let n = 1; n <= document.numPages && text.length < enough; n += 1) {
    const content = await (await document.getPage(n)).getTextContent();
    text += content.items.map((i) => (i.str ?? "") + (i.hasEOL ? "\n" : "")).join("") + "\n";
  }
  parentPort.postMessage({ text: text.slice(0, enough) });
}
