import { test, expect, vi } from "vitest";
import { resolveFavicon, fetchFavicon, faviconResponse, analyzeLogo } from "../dist/server.js";
import { logoStyle } from "../dist/index.js";
test("discovers declared icons without a network request", async () => {
  const page = "https://vite.dev/guide/";
  const html =
    '<base href="/images/"><base href="/wrong/"><link rel="icon" href="small.png" sizes="16x16"><link rel="shortcut icon" href="large.png" sizes="64x64">';
  expect(await resolveFavicon(page, { html })).toBe("https://vite.dev/images/large.png");
  expect(
    await resolveFavicon(page, { html: html + '<link rel="apple-touch-icon" href="/touch.png">' }),
  ).toBe("https://vite.dev/touch.png");
  expect(await resolveFavicon(page, { html: '<link rel="icon" href="data:bad">' })).toBe(
    "https://vite.dev/favicon.ico",
  );
  expect(
    await resolveFavicon(page, {
      html: '<html><head><script>const s = "</head>";</script><link rel="icon" href="/in-head.png"></head><link rel="apple-touch-icon" href="/after-head.png"><body><link rel="apple-touch-icon" href="/in-body.png"></body></html>',
    }),
  ).toBe("https://vite.dev/after-head.png");
  for (const html of [
    '<head><link rel="icon" href="/cut.png"><link rel="apple-touch-icon" href="/lost',
    '<link rel="icon" href="/cut.png"><p><link rel="apple-touch-icon" href="/in-body.png">',
    '<head><template><svg><frameset></svg></template><link rel="icon" href="/cut.png">',
  ])
    expect(await resolveFavicon(page, { html })).toBe("https://vite.dev/cut.png");
});
test("keeps queries and local addresses off providers and bounds responses", async () => {
  const mock = vi.spyOn(globalThis, "fetch").mockImplementation(
    async (url) =>
      new Response(url.includes("google") ? new Uint8Array(140000) : "icon", {
        headers: { "Content-Type": "image/png" },
      }),
  );
  for (const site of ["localhost", "127.0.0.1", "a.local", "10.0.0.1"])
    expect(await fetchFavicon(site)).toBe(null);
  expect(mock.mock.calls.length).toBe(0);
  const r = await fetchFavicon("vite.dev/page?private");
  expect(r.provider).toBe("duckduckgo");
  expect(mock.mock.calls.length).toBe(2);
  expect(mock.mock.calls[0][0].includes("private")).toBe(false);
  expect(await (await faviconResponse("vite.dev")).text()).toBe("icon");
  await expect(fetchFavicon("vite.dev", { signal: AbortSignal.abort() })).rejects.toMatchObject({
    name: "AbortError",
  });
});
test("stops at tenant boundaries", async () => {
  const mock = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response(null, { status: 404 }));
  const result = await faviconResponse("a.owner.github.io.", {
    providers: ["google"],
    parentDomain: true,
    fallback: "initial",
  });
  expect(await result.text()).toMatch(/>A</);
  expect(mock.mock.calls.length).toBe(2);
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
    expect(logoStyle(mark, { background: dark ? "#111" : "#fff" }).backgroundColor).toBe(
      dark ? "#fff" : "#000",
    );
    expect(logoStyle(mark, { background: dark ? "#fff" : "#111" })).toEqual({});
    expect(logoStyle({ ...mark, opaqueEdges: true }, { background: "#fff" })).toEqual({});
  }
});
test("parallel mode prefers the first provider and cancels a pending fallback", async () => {
  let cancelled = false;
  const mock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, { signal }) => {
    if (url.includes("google"))
      return new Response("png", { headers: { "content-type": "image/png" } });
    return new Promise((_, reject) =>
      signal.addEventListener("abort", () => {
        cancelled = true;
        reject(signal.reason);
      }),
    );
  });
  expect((await fetchFavicon("vite.dev", { parallel: true })).provider).toBe("google");
  expect(mock.mock.calls.length).toBe(2);
  expect(cancelled).toBe(true);
});
