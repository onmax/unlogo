import { readFile } from "node:fs/promises";
import { resolve, basename } from "node:path";
import { instructions } from "@vite-pwa/assets-generator/api/instructions";
import { generateManifestIconsEntry } from "@vite-pwa/assets-generator/api/generate-manifest-icons-entry";
import { parse } from "parse5";
import type { Plugin, ResolvedConfig } from "vite";

interface Options {
  logo: string;
  manifest?: Record<string, unknown>;
}
async function generate(config: ResolvedConfig, { logo, manifest }: Options) {
  const file = resolve(config.root, logo);
  const source = await readFile(file);
  const plan = await instructions({
    imageResolver: () => source,
    imageName: basename(file),
    preset: "minimal-2023",
    htmlLinks: { xhtml: false, includeId: false },
    basePath: config.base,
    resolveSvgName: () => "favicon.svg",
  });
  const files = new Map<string, { data: Buffer; type: string }>();
  const links: { rel: string; html: string }[] = [];
  for (const asset of [
    ...Object.values(plan.favicon),
    ...Object.values(plan.transparent),
    ...Object.values(plan.maskable),
    ...Object.values(plan.apple),
  ]) {
    if (asset.link && asset.linkObject) links.push({ rel: asset.linkObject.rel, html: asset.link });
    files.set(asset.name, { data: await asset.buffer(), type: asset.mimeType });
  }
  if (manifest) {
    const name = "manifest.webmanifest";
    const json = { ...generateManifestIconsEntry("object", plan), ...manifest };
    files.set(name, { data: Buffer.from(JSON.stringify(json)), type: "application/manifest+json" });
    links.push({
      rel: "manifest",
      html: '<link rel="manifest" href="' + config.base + name + '">',
    });
  }
  return { files, links };
}
export function siteIcons(options: Options): Plugin {
  let config: ResolvedConfig;
  let pending: ReturnType<typeof generate> | undefined;
  const assets = () => (pending ??= generate(config, options));
  return {
    name: "unlogo:site-icons",
    configResolved(value) {
      config = value;
    },
    async buildStart() {
      this.addWatchFile(resolve(config.root, options.logo));
      pending = undefined;
      if (config.command === "build")
        for (const [fileName, { data }] of (await assets()).files)
          this.emitFile({ type: "asset", fileName, source: data });
    },
    configureServer(server) {
      server.watcher.on("change", (path) => {
        if (path === resolve(config.root, options.logo)) pending = undefined;
      });
      server.middlewares.use(async (req, res, next) => {
        try {
          const path = req.url?.split("?")[0];
          if (!path?.startsWith(config.base)) return next();
          const name = path.slice(config.base.length);
          const file = name && (await assets()).files.get(name);
          if (!file) return next();
          res.setHeader("content-type", file.type);
          res.end(file.data);
        } catch (e) {
          next(e);
        }
      });
    },
    async transformIndexHtml(html) {
      const root = parse(html).childNodes.find((n) => n.nodeName === "html");
      const head =
        root && "childNodes" in root
          ? root.childNodes.find((n) => n.nodeName === "head")
          : undefined;
      const rels = new Set<string>();
      if (head && "childNodes" in head)
        for (const tag of head.childNodes) {
          if (tag.nodeName !== "link" || !("attrs" in tag)) continue;
          const rel = tag.attrs.find((a) => a.name === "rel")?.value;
          for (const token of rel?.toLowerCase().split(/\s+/) ?? []) rels.add(token);
        }
      const markup = (await assets()).links
        .filter((l) => !rels.has(l.rel))
        .map((l) => l.html)
        .join("\n");
      return html.replace(/<\/head\s*>/i, () => markup + "\n</head>");
    },
  };
}
