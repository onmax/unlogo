import { test, expect } from "vitest";
import { favicon, avatar, createFaviconUrl, iconOf, logo, logoStyle } from "../dist/index.js";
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
test("providers get the bare hostname", () => {
  expect(favicon("vite.dev.", { provider: "duckduckgo" })).toBe(
    "https://icons.duckduckgo.com/ip3/vite.dev.ico",
  );
  expect(favicon("  https://vite.dev:8443/guide  ", { provider: "google" })).toBe(
    "https://www.google.com/s2/favicons?domain=vite.dev&sz=32",
  );
  expect(favicon("münchen.de", { provider: "duckduckgo" })).toBe(
    "https://icons.duckduckgo.com/ip3/xn--mnchen-3ya.de.ico",
  );
  expect(logo("vite.dev", { provider: "google" })).toBe(
    "https://www.google.com/s2/favicons?domain=vite.dev&sz=128",
  );
  expect(logo("vite.dev", { provider: "google", size: 256 })).toBe(
    "https://www.google.com/s2/favicons?domain=vite.dev&sz=256",
  );
  expect(
    createFaviconUrl({ endpoint: "https://cdn.test/icons" })("https://vite.dev:8443/x?q=1", {
      size: 64,
    }),
  ).toBe("https://cdn.test/icons/vite.dev?size=64");
});
test("rejects URL objects and relative inputs that are not a site", () => {
  for (const site of [
    new URL("https://user:pass@vite.dev"),
    new URL("https://user@vite.dev"),
    new URL("ftp://vite.dev"),
    "/guide",
    "?q=1",
    "#top",
    "   ",
  ])
    expect(() => favicon(site)).toThrow(TypeError);
  expect(favicon("HTTP://vite.dev/guide")).toBe("http://vite.dev/favicon.ico");
  expect(iconOf(new URL("https://vite.dev/guide"))).toBe("https://vite.dev/favicon.ico");
  expect(iconOf("vite.dev")).toBe("https://vite.dev/favicon.ico");
});
test("avatars accept a handle, a size and a provider prefix in any case", () => {
  expect(avatar("@onmax", 32)).toBe("https://github.com/onmax.png?size=32");
  expect(avatar("onmax")).toBe("https://github.com/onmax.png?size=64");
  expect(avatar("GitHub:onmax")).toBe("https://github.com/onmax.png?size=64");
  expect(avatar("Bluesky:onmax.dev")).toBe("https://unavatar.io/bluesky/onmax.dev?fallback=false");
  for (const user of ["", "@", ".", ".."]) expect(() => avatar(user)).toThrow(TypeError);
});
test("a plate is forced, skipped or chosen from the mark and the background", () => {
  const light = { backgroundColor: "#fff", borderRadius: "15%" };
  const dark = { backgroundColor: "#000", borderRadius: "15%" };
  const black = { opaqueEdges: false, luminance: [0, 0, 0] };
  const white = { opaqueEdges: false, luminance: [1, 1, 1] };
  expect(logoStyle(undefined, { plate: "light" })).toEqual(light);
  expect(logoStyle(undefined, { plate: "dark" })).toEqual(dark);
  expect(logoStyle(black, { plate: "none", background: "#000" })).toEqual({});
  expect(logoStyle(undefined, { background: "#000" })).toEqual({});
  expect(logoStyle(black, { background: "#000" })).toEqual(light);
  expect(logoStyle(black, { background: "#000000" })).toEqual(light);
  expect(logoStyle(white, { background: "#FFF" })).toEqual(dark);
  expect(logoStyle(white)).toEqual(dark);
  expect(logoStyle(black)).toEqual({});
  // Half of the mark already reads on the background, so it stays bare.
  const grey = { opaqueEdges: false, luminance: [0.2, 0.2, 1, 1] };
  expect(logoStyle(grey, { background: "#fff" })).toEqual({});
  // Neither plate reads better for a mid-grey mark on mid-grey, so the light one wins.
  expect(
    logoStyle({ opaqueEdges: false, luminance: [0.2, 0.2] }, { background: "#7c7c7c" }),
  ).toEqual(light);
  expect(logoStyle({ opaqueEdges: false, luminance: [0, 0, 1] }, { background: "#000" })).toEqual(
    light,
  );
  for (const background of ["black", "#12", "#12345", "rgb(0,0,0)"])
    expect(() => logoStyle(black, { background })).toThrow("Expected #rgb or #rrggbb");
});
