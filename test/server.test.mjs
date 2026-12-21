import test from "node:test";
import assert from "node:assert/strict";
import { resolveFavicon, fetchFavicon, faviconResponse, analyzeLogo } from "../dist/server.js";
import { logoStyle } from "../dist/index.js";
test("discovers declared icons without a network request", async () => {
  const page = "https://vite.dev/guide/";
  const html =
    '<base href="/images/"><base href="/wrong/"><link rel="icon" href="small.png" sizes="16x16"><link rel="shortcut icon" href="large.png" sizes="64x64">';
  assert.equal(await resolveFavicon(page, { html }), "https://vite.dev/images/large.png");
  assert.equal(
    await resolveFavicon(page, { html: html + '<link rel="apple-touch-icon" href="/touch.png">' }),
    "https://vite.dev/touch.png",
  );
  assert.equal(
    await resolveFavicon(page, { html: '<link rel="icon" href="data:bad">' }),
    "https://vite.dev/favicon.ico",
  );
});
test("keeps queries and local addresses off providers and bounds responses", async (t) => {
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async (url) =>
      new Response(url.includes("google") ? new Uint8Array(140000) : "icon", {
        headers: { "Content-Type": "image/png" },
      }),
  );
  for (const site of ["localhost", "127.0.0.1", "a.local", "10.0.0.1"])
    assert.equal(await fetchFavicon(site), null);
  assert.equal(mock.mock.callCount(), 0);
  const r = await fetchFavicon("vite.dev/page?private");
  assert.equal(r.provider, "duckduckgo");
  assert.equal(mock.mock.calls.length, 2);
  assert.equal(mock.mock.calls[0].arguments[0].includes("private"), false);
  assert.equal(await (await faviconResponse("vite.dev")).text(), "icon");
  await assert.rejects(fetchFavicon("vite.dev", { signal: AbortSignal.abort() }), {
    name: "AbortError",
  });
});
test("stops at tenant boundaries", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  const result = await faviconResponse("a.owner.github.io.", {
    providers: ["google"],
    parentDomain: true,
    fallback: "initial",
  });
  assert.match(await result.text(), />A</);
  assert.equal(mock.mock.callCount(), 2);
});
test("adds contrast only for a mark that needs it", async () => {
  for (const fill of ["black", "white"]) {
    const mark = await analyzeLogo(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="10" fill="' +
          fill +
          '"/></svg>',
      ),
    );
    const dark = fill === "black";
    assert.equal(
      logoStyle(mark, { background: dark ? "#111" : "#fff" }).backgroundColor,
      dark ? "#fff" : "#000",
    );
    assert.deepEqual(logoStyle(mark, { background: dark ? "#fff" : "#111" }), {});
    assert.deepEqual(logoStyle({ ...mark, opaqueEdges: true }, { background: "#fff" }), {});
  }
});
test("parallel mode prefers the first provider and cancels a pending fallback", async (t) => {
  let cancelled = false;
  const mock = t.mock.method(globalThis, "fetch", async (url, { signal }) => {
    if (url.includes("google"))
      return new Response("png", { headers: { "content-type": "image/png" } });
    return new Promise((_, reject) =>
      signal.addEventListener("abort", () => {
        cancelled = true;
        reject(signal.reason);
      }),
    );
  });
  assert.equal((await fetchFavicon("vite.dev", { parallel: true })).provider, "google");
  assert.equal(mock.mock.callCount(), 2);
  assert.equal(cancelled, true);
});
