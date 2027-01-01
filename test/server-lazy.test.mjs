import { test, expect } from "vitest";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

test("importing analyzeLogo or resolving HTML does not load tldts", () => {
  const serverUrl = pathToFileURL(resolve("dist/server.js")).href;
  const loader =
    "data:text/javascript," +
    encodeURIComponent(
      'export async function resolve(specifier, context, next) { if (specifier === "tldts") throw new Error("tldts loaded eagerly"); return next(specifier, context); }',
    );
  const script = `
    import { register } from "node:module";
    register(${JSON.stringify(loader)});
    const { analyzeLogo, resolveFavicon } = await import(${JSON.stringify(serverUrl)});
    if (typeof analyzeLogo !== "function") throw new Error("missing analyzeLogo");
    const url = await resolveFavicon("https://vite.dev", { html: '<link rel="icon" href="/icon.png">' });
    process.stdout.write(url);
  `;
  const out = execFileSync(process.execPath, ["--input-type=module", "-e", script], {
    encoding: "utf8",
  });
  expect(out).toBe("https://vite.dev/icon.png");
});
