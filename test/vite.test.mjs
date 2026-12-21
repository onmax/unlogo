import { test, expect } from "vitest";
import { mkdir, mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { siteIcons } from "../dist/vite.js";
import sharp from "sharp";
test("builds site icons under a base and preserves a manual icon", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "unlogo-"));
  t.onTestFinished(() => rm(root, { recursive: true, force: true }));
  await writeFile(
    join(root, "logo.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="44"/></svg>',
  );
  for (const manual of [false, true]) {
    await writeFile(
      join(root, "index.html"),
      "<html><head>" +
        (manual ? '<link rel="icon" href="https://example.com/custom.png">' : "") +
        "</head><body></body></html>",
    );
    await build({
      root,
      base: "/docs/",
      logLevel: "error",
      plugins: [siteIcons({ logo: "logo.svg", manifest: { name: "Example" } })],
    });
    const asset = (name) => readFile(join(root, "dist", name));
    const html = String(await asset("index.html"));
    expect(html).toMatch(/href="\/docs\/apple-touch-icon-180x180.png"/);
    expect(html.includes("/docs/favicon.svg")).toBe(!manual);
    expect(html.includes("custom.png")).toBe(manual);
    expect((await sharp(await asset("pwa-192x192.png")).metadata()).width).toBe(192);
    expect((await asset("favicon.ico")).length).toBeTruthy();
    const manifest = JSON.parse(await asset("manifest.webmanifest"));
    expect(manifest.name).toBe("Example");
    expect(manifest.icons.some((i) => i.sizes === "512x512")).toBeTruthy();
  }
});

test("dev middleware ignores unrelated requests and retries a missing logo", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "unlogo-dev-"));
  t.onTestFinished(() => rm(root, { recursive: true, force: true }));
  const plugin = siteIcons({ logo: "logo.svg" });
  plugin.configResolved({ root, base: "/docs/", command: "serve" });
  let middleware;
  plugin.configureServer({
    watcher: { on() {} },
    middlewares: {
      use(fn) {
        middleware = fn;
      },
    },
  });
  const request = (url) =>
    new Promise((resolve, reject) => {
      middleware({ url }, { setHeader() {}, end: resolve }, (error) =>
        error ? reject(error) : resolve(null),
      );
    });
  expect(await request("/docs/@vite/client")).toBeNull();
  for (const name of ["unrelated.png", "manifest.webmanifest", "pwa-123x123.png"])
    expect(await request("/docs/" + name)).toBeNull();
  await expect(request("/docs/favicon.ico")).rejects.toMatchObject({ code: "ENOENT" });
  await writeFile(
    join(root, "logo.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="44"/></svg>',
  );
  expect(await request("/docs/favicon.ico?v=1")).toBeInstanceOf(Uint8Array);
});

test("relative bases resolve icons from nested HTML pages", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "unlogo-pages-"));
  t.onTestFinished(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "nested"));
  const input = join(root, "nested/index.html");
  await writeFile(input, "<html><head></head><body></body></html>");
  await writeFile(
    join(root, "logo.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="44"/></svg>',
  );
  await build({
    root,
    base: "./",
    logLevel: "error",
    build: { rollupOptions: { input } },
    plugins: [siteIcons({ logo: "logo.svg" })],
  });
  expect(await readFile(join(root, "dist/nested/index.html"), "utf8")).toContain(
    'href="../favicon.ico"',
  );
});
