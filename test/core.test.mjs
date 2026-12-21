import test from "node:test";
import assert from "node:assert/strict";
import { favicon, avatar, createFaviconUrl, iconOf, logo } from "../dist/index.js";
test("URLs retain the origin, never the path or query", () => {
  assert.equal(favicon("vite.dev/guide?q=private"), "https://vite.dev/favicon.ico");
  assert.equal(logo(new URL("http://localhost:3000/page")), "http://localhost:3000/favicon.ico");
  assert.equal(
    favicon("https://vite.dev/foo", { provider: "google", size: 64 }),
    "https://www.google.com/s2/favicons?domain=vite.dev&sz=64",
  );
  assert.equal(createFaviconUrl({ endpoint: "/icons/" })("vite.dev"), "/icons/vite.dev?size=32");
  for (const url of ["javascript:alert(1)", "file:///tmp", "https://user:pass@vite.dev", ""])
    assert.throws(() => favicon(url), TypeError);
});
test("does not construct external URLs for local hosts", () => {
  for (const site of ["localhost", "127.0.0.1", "[::1]", "office.local."])
    assert.throws(() => favicon(site, { provider: "google" }), TypeError);
});
test("handles and providers", () => {
  assert.equal(iconOf("@onmax"), "https://github.com/onmax.png?size=64");
  assert.equal(avatar("bluesky:a/b"), "https://unavatar.io/bluesky/a%2Fb?fallback=false");
});
