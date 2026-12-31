import { readFile } from "node:fs/promises";
import { resolve, basename, relative, dirname, sep } from "node:path";
import { instructions } from "@vite-pwa/assets-generator/api/instructions";
import { generateManifestIconsEntry } from "@vite-pwa/assets-generator/api/generate-manifest-icons-entry";
import * as parse5 from "parse5";
import type { Plugin, ResolvedConfig } from "vite";
import { headChildNodes } from "./head.js";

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
  const assets = [
    ...Object.values(plan.favicon),
    ...Object.values(plan.transparent),
    ...Object.values(plan.maskable),
    ...Object.values(plan.apple),
  ];
  const links: Record<string, string>[] = [];
  for (const asset of assets) {
    if (asset.linkObject) {
      const { id, ...attrs } = asset.linkObject;
      links.push(attrs);
    }
  }
  // Each render decodes the whole logo, so more lanes multiply peak memory.
  const buffers: Buffer[] = [];
  const queue = assets.entries();
  const lane = async () => {
    for (const [i, asset] of queue) buffers[i] = await asset.buffer();
  };
  await Promise.all([lane(), lane()]);
  const files = new Map<string, { data: Buffer; type: string }>();
  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    files.set(asset.name, { data: buffers[i], type: asset.mimeType });
  }
  if (manifest) {
    const name = "manifest.webmanifest";
    const json = { ...generateManifestIconsEntry("object", plan), ...manifest };
    files.set(name, { data: Buffer.from(JSON.stringify(json)), type: "application/manifest+json" });
    links.push({
      rel: "manifest",
      href: config.base + name,
    });
  }
  return { files, links };
}
export function siteIcons(options: Options): Plugin {
  const names = new Set([
    "favicon.ico",
    "pwa-64x64.png",
    "pwa-192x192.png",
    "pwa-512x512.png",
    "maskable-icon-512x512.png",
    "apple-touch-icon-180x180.png",
  ]);
  if (/\.svg$/i.test(options.logo)) names.add("favicon.svg");
  if (options.manifest) names.add("manifest.webmanifest");
  let config: ResolvedConfig;
  let pending: ReturnType<typeof generate> | undefined;
  function assets() {
    if (pending) return pending;
    const task = generate(config, options);
    pending = task;
    task.catch(() => {
      if (pending === task) pending = undefined;
    });
    return task;
  }
  return {
    name: "unlogo:site-icons",
    applyToEnvironment(environment) {
      return environment.config.consumer === "client";
    },
    configResolved(value) {
      config = value;
    },
    async buildStart() {
      this.addWatchFile(resolve(config.root, options.logo));
      if (config.command === "build")
        for (const [fileName, { data }] of (await assets()).files)
          this.emitFile({ type: "asset", fileName, source: data });
    },
    watchChange(id) {
      if (resolve(id) === resolve(config.root, options.logo)) pending = undefined;
    },
    configureServer(server) {
      const invalidate = (path: string) => {
        if (path === resolve(config.root, options.logo)) pending = undefined;
      };
      for (const event of ["add", "change", "unlink"] as const)
        server.watcher.on(event, invalidate);
      server.middlewares.use(async (req, res, next) => {
        try {
          const path = req.url?.split("?")[0];
          if (!path?.startsWith(config.base)) return next();
          const name = path.slice(config.base.length);
          if (!names.has(name)) return next();
          const file = (await assets()).files.get(name);
          if (!file) return next();
          res.setHeader("content-type", file.type);
          res.end(file.data);
        } catch (e) {
          next(e);
        }
      });
    },
    async transformIndexHtml(html, context) {
      const prefix =
        config.base === "./" || config.base === ""
          ? relative(dirname(context.filename), config.root).split(sep).join("/")
          : "";
      const rels = new Set<string>();
      for (const tag of headChildNodes(parse5, html)) {
        if (tag.nodeName !== "link" || !("attrs" in tag)) continue;
        const rel = tag.attrs.find((a) => a.name === "rel")?.value;
        for (const token of rel?.toLowerCase().split(/\s+/) ?? []) rels.add(token);
      }
      return (await assets()).links
        .filter((l) => !rels.has(l.rel))
        .map((attrs) => ({
          tag: "link",
          attrs: prefix
            ? { ...attrs, href: prefix + "/" + attrs.href.replace(/^\.\//, "") }
            : attrs,
          injectTo: "head" as const,
        }));
    },
  };
}
