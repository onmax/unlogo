import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { siteIcons } from "../dist/vite.js";
import sharp from "sharp";
test("builds site icons under a base and preserves a manual icon", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "unlogo-"));
  t.after(() => rm(root, { recursive: true, force: true }));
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
    assert.match(html, /href="\/docs\/apple-touch-icon-180x180.png"/);
    assert.equal(html.includes("/docs/favicon.svg"), !manual);
    assert.equal(html.includes("custom.png"), manual);
    assert.equal((await sharp(await asset("pwa-192x192.png")).metadata()).width, 192);
    assert.ok((await asset("favicon.ico")).length);
    const manifest = JSON.parse(await asset("manifest.webmanifest"));
    assert.equal(manifest.name, "Example");
    assert.ok(manifest.icons.some((i) => i.sizes === "512x512"));
  }
});
