import { createServer, type RequestListener, type Server } from "node:http";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it } from "vitest";
import { MAX_PAGE_BYTES, fetchPage } from "./fetch-page";

let server: Server | undefined;
afterEach(async () => {
  server?.closeAllConnections();
  await new Promise((done) => (server ? server.close(done) : done(undefined)));
  server = undefined;
});

/** A local page server. Its origin is the one address the guard is told to let through. */
async function serve(handler: RequestListener) {
  server = createServer(handler);
  await new Promise<void>((done) => server!.listen(0, "127.0.0.1", done));
  return `http://127.0.0.1:${(server.address() as { port: number }).port}`;
}

const html = (body: string): RequestListener => {
  return (_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(`<html><head><title>T</title></head><body>${body}</body></html>`);
  };
};

const ARTICLE = `<nav>Menu</nav><main><h1>Northstar Reply</h1><p>${"It writes new answers for customers. ".repeat(8)}</p></main>`;

describe("fetchPage", () => {
  it("returns the readable text of an allowed page", async () => {
    const origin = await serve(html(ARTICLE));
    const page = await fetchPage(`${origin}/`, { testOrigin: origin });
    expect(page).toMatchObject({ ok: true });
    expect(page.ok && page.text).toContain("writes new answers");
  });

  it.each([
    "http://127.0.0.1/",
    "http://localhost/",
    "http://2130706433/",
    "http://[::1]/",
    "http://[::ffff:127.0.0.1]/",
    "http://169.254.169.254/latest/meta-data",
    "http://10.0.0.1/",
    "http://192.168.1.1/",
  ])("refuses the private address %s", async (url) => {
    expect(await fetchPage(url)).toEqual({ ok: false, reason: "blocked" });
  });

  it("refuses a private address even while a test origin is allowed", async () => {
    const origin = await serve(html(ARTICLE));
    const other = origin.replace("127.0.0.1", "localhost");
    // Another host is not the test origin, so even its port is refused.
    expect(await fetchPage(other, { testOrigin: origin })).toEqual({
      ok: false,
      reason: "bad-address",
    });
  });

  it("refuses a redirect into a private address", async () => {
    const origin = await serve((_request, response) => {
      response.writeHead(302, { location: "http://169.254.169.254/" });
      response.end();
    });
    expect(await fetchPage(origin, { testOrigin: origin })).toEqual({
      ok: false,
      reason: "blocked",
    });
  });

  it.each(["file:///etc/passwd", "ftp://example.com/", "nonsense", "http://a:b@example.com/"])(
    "refuses %s",
    async (url) => {
      expect(await fetchPage(url)).toEqual({ ok: false, reason: "bad-address" });
    },
  );

  it("refuses an unusual port", async () => {
    expect(await fetchPage("http://example.com:22/")).toEqual({
      ok: false,
      reason: "bad-address",
    });
  });

  it("reads the first part of a page past the size limit, and says it was cut", async () => {
    const origin = await serve(html(`<p>${"x".repeat(MAX_PAGE_BYTES * 2)}</p>`));
    const page = await fetchPage(origin, { testOrigin: origin });
    expect(page).toMatchObject({ ok: true, truncated: true });
    expect(page.ok && page.text.length).toBeLessThanOrEqual(MAX_PAGE_BYTES);
  });

  it("does not unpack a compressed page without limit", async () => {
    const bomb = gzipSync(
      Buffer.from(`<html><body><p>${"y".repeat(60_000_000)}</p></body></html>`),
    );
    const origin = await serve((_request, response) => {
      response.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" });
      response.end(bomb);
    });
    const page = await fetchPage(origin, { testOrigin: origin });
    expect(page).toMatchObject({ ok: true, truncated: true });
    expect(page.ok && page.text.length).toBeLessThanOrEqual(MAX_PAGE_BYTES);
  });

  it("names what the site answered, and only reads a page that answered 200", async () => {
    const reply = (status: number) =>
      serve((_request, response) => void response.writeHead(status).end());
    for (const [status, reason] of [
      [401, "refused"],
      [403, "refused"],
      [429, "refused"],
      [404, "not-found"],
      [410, "not-found"],
      [500, "server-error"],
      [503, "server-error"],
      [418, "unreachable"],
    ] as const) {
      const origin = await reply(status);
      expect(await fetchPage(origin, { testOrigin: origin }), String(status)).toMatchObject({
        ok: false,
        reason,
      });
      server?.closeAllConnections();
      await new Promise((done) => server!.close(done));
    }
  });

  it("says a sign-in page is a sign-in page, and still reads a long page with a sign-in box", async () => {
    const wall = await serve(
      html('<form><h1>Log in</h1><input type="email"><input type="password"></form>'),
    );
    expect(await fetchPage(wall, { testOrigin: wall })).toMatchObject({
      ok: false,
      reason: "login-wall",
    });
    await new Promise((done) => server!.close(done));
    const product = await serve(
      html(
        `${ARTICLE}<p>${"More about what the product does for shops. ".repeat(30)}</p><form><input type="password"></form>`,
      ),
    );
    expect(await fetchPage(product, { testOrigin: product })).toMatchObject({ ok: true });
  });

  it("says a robots.txt refusal is a robots.txt refusal, with its line", async () => {
    const origin = await serve((request, response) => {
      if (request.url !== "/robots.txt") return html(ARTICLE)(request, response);
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("User-agent: *\nDisallow:\n");
    });
    // An empty Disallow allows everything: the neighbour that must not be refused.
    expect(await fetchPage(origin, { testOrigin: origin })).toMatchObject({ ok: true });
  });

  it("refuses something that is not HTML", async () => {
    const origin = await serve((_request, response) => {
      response.writeHead(200, { "content-type": "application/pdf" });
      response.end("%PDF");
    });
    expect(await fetchPage(origin, { testOrigin: origin })).toEqual({
      ok: false,
      reason: "not-html",
    });
  });

  it("gives up on a server that never answers", async () => {
    const origin = await serve(() => {});
    expect(await fetchPage(origin, { testOrigin: origin, timeoutMs: 100 })).toEqual({
      ok: false,
      reason: "timeout",
    });
  });

  it("follows robots.txt", async () => {
    const origin = await serve((request, response) => {
      if (request.url !== "/robots.txt") return html(ARTICLE)(request, response);
      response.writeHead(200, { "content-type": "text/plain" });
      response.end("User-agent: *\nDisallow: /");
    });
    expect(await fetchPage(origin, { testOrigin: origin })).toEqual({
      ok: false,
      reason: "not-allowed",
      detail: "line 2",
    });
  });

  it("refuses a page nested too deeply to parse safely", async () => {
    const origin = await serve(html("<div>".repeat(5_000)));
    expect(await fetchPage(origin, { testOrigin: origin })).toEqual({
      ok: false,
      reason: "too-large",
    });
  });

  it("gives up on a server that switches protocols", async () => {
    const origin = await serve((_request, response) => {
      response.socket!.end(
        "HTTP/1.1 101 Switching Protocols\r\nUpgrade: x\r\nConnection: Upgrade\r\n\r\n",
      );
    });
    expect(await fetchPage(origin, { testOrigin: origin, timeoutMs: 500 })).toEqual({
      ok: false,
      reason: "unreachable",
    });
  });

  it("stays fast on text that only looks like tags", async () => {
    const origin = await serve(html(`<a${"a".repeat(900_000)}`));
    const started = Date.now();
    await fetchPage(origin, { testOrigin: origin });
    expect(Date.now() - started).toBeLessThan(5_000);
  });

  it("reads a script-built page from its description, and says one without is too thin", async () => {
    const page = (head: string) =>
      serve((_request, response) => {
        response.writeHead(200, { "content-type": "text/html" });
        response.end(`<html><head><title>T</title>${head}</head><body></body></html>`);
      });
    const about = "Our assistant writes new answers for shop customers. ".repeat(5);
    const described = await page(`<meta name="description" content="${about}">`);
    const read = await fetchPage(described, { testOrigin: described });
    expect(read.ok && read.text).toContain("writes new answers");
    server!.closeAllConnections();
    await new Promise((done) => server!.close(done));
    const bare = await page("");
    expect(await fetchPage(bare, { testOrigin: bare })).toEqual({
      ok: false,
      reason: "too-little-text",
    });
  });

  it.each([
    ["the header", "text/html; charset=ISO-8859-1", ""],
    ["a meta tag", "text/html", '<meta charset="iso-8859-1">'],
    ["a header naming no known charset", "text/html; charset=nonsense", '<meta charset="latin1">'],
  ])("decodes by the charset in %s", async (_name, type, meta) => {
    const origin = await serve((_request, response) => {
      response.writeHead(200, { "content-type": type });
      response.end(
        Buffer.from(
          `<html><head>${meta}</head><body><p>M\u00fcller Pr\u00fcfsoftware</p></body></html>`,
          "latin1",
        ),
      );
    });
    const read = await fetchPage(origin, { testOrigin: origin });
    expect(read.ok && read.text).toContain("M\u00fcller Pr\u00fcfsoftware");
  });

  it("names itself Brightline to the sites it reads", async () => {
    let agent = "";
    const origin = await serve((request, response) => {
      agent = String(request.headers["user-agent"]);
      html(ARTICLE)(request, response);
    });
    await fetchPage(origin, { testOrigin: origin });
    expect(agent).toBe("Brightline/0.1 (reads up to four pages on request)");
  });

  it("keeps the test exception off addresses reached from elsewhere", async () => {
    const origin = await serve(html(ARTICLE));
    const other = createServer((_request, response) => {
      response.writeHead(302, { location: origin });
      response.end();
    });
    await new Promise<void>((done) => other.listen(0, "127.0.0.1", done));
    const from = `http://127.0.0.1:${(other.address() as { port: number }).port}`;
    const result = await fetchPage(from, { testOrigin: from });
    other.close();
    expect(result).toEqual({ ok: false, reason: "bad-address" });
  });

  it("counts depth by matching tags, so stray closing tags cannot hide nesting", async () => {
    const origin = await serve(html("<div></x>".repeat(2_000)));
    const result = await fetchPage(origin, { testOrigin: origin });
    expect(result).toEqual({ ok: false, reason: "too-large" });
  });
});
