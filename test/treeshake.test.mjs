import { test, expect } from "vitest";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "vite";

const dist = resolve("dist");

async function bundle(root, name, source, external) {
  const entry = join(root, name + ".js");
  await writeFile(entry, source);
  const result = await build({
    root,
    logLevel: "silent",
    configFile: false,
    build: {
      write: false,
      minify: true,
      rolldownOptions: {
        input: entry,
        external,
        preserveEntrySignatures: "strict",
        treeshake: true,
        output: { format: "es", codeSplitting: false },
      },
    },
  });
  const outputs = Array.isArray(result) ? result : [result];
  return outputs[0].output.find((item) => item.type === "chunk").code;
}

for (const framework of ["vue", "react"]) {
  test(framework + " components tree-shake unused helpers", async (t) => {
    const root = await mkdtemp(join(tmpdir(), "unlogo-treeshake-"));
    t.onTestFinished(() => rm(root, { recursive: true, force: true }));
    const entry = join(dist, framework + ".js");

    const faviconCode = await bundle(
      root,
      framework + "-favicon",
      `export { Favicon } from ${JSON.stringify(entry)};`,
      [framework],
    );
    expect(faviconCode).toContain("favicon.ico");
    expect(faviconCode).not.toContain("unavatar.io");
    expect(faviconCode).not.toContain("3294.6");

    const avatarCode = await bundle(
      root,
      framework + "-avatar",
      `export { Avatar } from ${JSON.stringify(entry)};`,
      [framework],
    );
    expect(avatarCode).toContain("unavatar.io");
    expect(avatarCode).not.toContain("favicon.ico");
    expect(avatarCode).not.toContain("3294.6");

    const logoCode = await bundle(
      root,
      framework + "-logo",
      `export { Logo } from ${JSON.stringify(entry)};`,
      [framework],
    );
    expect(logoCode).toContain("3294.6");
    expect(logoCode).not.toContain("unavatar.io");
  });
}
