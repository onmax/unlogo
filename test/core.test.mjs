import { test, expect } from "vitest";
import { favicon, avatar, createFaviconUrl, iconOf, logo } from "../dist/index.js";
test("URLs retain the origin, never the path or query", () => {
  expect(favicon("example.com:8080?q=1")).toBe("https://example.com:8080/favicon.ico");
  expect(favicon("vite.dev/guide?q=private")).toBe("https://vite.dev/favicon.ico");
  expect(logo(new URL("http://localhost:3000/page"))).toBe("http://localhost:3000/favicon.ico");
  expect(favicon("https://vite.dev/foo", { provider: "google", size: 64 })).toBe(
    "https://www.google.com/s2/favicons?domain=vite.dev&sz=64",
  );
  expect(createFaviconUrl({ endpoint: "/icons/" })("vite.dev")).toBe("/icons/vite.dev?size=32");
  for (const url of ["javascript:alert(1)", "file:///tmp", "https://user:pass@vite.dev", ""])
    expect(() => favicon(url)).toThrow(TypeError);
});
test("does not construct external URLs for local hosts", () => {
  for (const site of [
    "localhost",
    "127.0.0.1",
    "[::1]",
    "office.local.",
    "printer.home.arpa",
    "printer.home.arpa..",
    "localhost..",
  ])
    expect(() => favicon(site, { provider: "google" })).toThrow(TypeError);
});
test("handles and providers", () => {
  expect(iconOf("@onmax")).toBe("https://github.com/onmax.png?size=64");
  expect(avatar("bluesky:a/b")).toBe("https://unavatar.io/bluesky/a%2Fb?fallback=false");
});
