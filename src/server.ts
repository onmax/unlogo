import { parse } from "tldts";
import { headChildNodes } from "./head.js";
import { faviconUrl, siteUrl, type Site, type Provider } from "./index.js";
export { analyzeLogo } from "./analyze.js";

type Remote = Exclude<Provider, "origin">;
export interface FetchOptions {
  size?: number;
  providers?: readonly Remote[];
  signal?: AbortSignal;
  parentDomain?: boolean;
  parallel?: boolean;
}
const allowed = new Set([
  "image/png",
  "image/webp",
  "image/jpeg",
  "image/gif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
]);
const MAX_ICON_BYTES = 64 * 1024;

async function readIcon(response: Response) {
  const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  const contentLength = Number(response.headers.get("content-length"));
  const reader = response.body?.getReader();
  if (!reader) return null;
  try {
    if (
      !response.ok ||
      !type ||
      !allowed.has(type) ||
      (Number.isFinite(contentLength) && contentLength > MAX_ICON_BYTES)
    )
      return null;
    const data = new Uint8Array(MAX_ICON_BYTES);
    let offset = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) return offset ? { type, bytes: data.slice(0, offset) } : null;
      if (offset + value.length > data.length) return null;
      data.set(value, offset);
      offset += value.length;
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

export async function fetchFavicon(
  site: Site,
  {
    size = 64,
    providers = ["google", "duckduckgo"],
    signal,
    parentDomain = false,
    parallel = false,
  }: FetchOptions = {},
) {
  signal?.throwIfAborted();
  let hostname = siteUrl(site).hostname.replace(/\.+$/, "");
  const { domain, isIcann, isPrivate, isSpecialUse } = parse(hostname, {
    allowPrivateDomains: true,
    detectSpecialUse: true,
  });
  if (!domain || isSpecialUse || (!isIcann && !isPrivate)) return null;
  const deadline = AbortSignal.timeout(8000);
  while (!deadline.aborted) {
    const cancel = new AbortController();
    const lookup = async (provider: Remote) => {
      if (provider !== "google" && provider !== "duckduckgo") return null;
      const url = faviconUrl(hostname, { size, provider });
      const timeout = AbortSignal.any([
        deadline,
        cancel.signal,
        AbortSignal.timeout(3500),
        ...(signal ? [signal] : []),
      ]);
      try {
        const image = await readIcon(await fetch(url, { signal: timeout }));
        return image ? { ...image, provider, hostname, url } : null;
      } catch {
        return null;
      }
    };
    const pending = parallel ? providers.map(lookup) : undefined;
    for (const [i, provider] of providers.entries()) {
      const image = await (pending?.[i] ?? lookup(provider));
      signal?.throwIfAborted();
      if (image) {
        cancel.abort();
        return image;
      }
    }
    if (!parentDomain || hostname === domain) break;
    hostname = hostname.slice(hostname.indexOf(".") + 1);
  }
  return null;
}

async function fromHtml(site: Site, html: string) {
  const parse5 = await import("parse5");
  const tags = headChildNodes(parse5, html);
  const page = siteUrl(site);
  let base: URL | undefined;
  const candidates: { href: string; apple: boolean; size: number }[] = [];
  for (const tag of tags) {
    if (!("attrs" in tag)) continue;
    const {
      href,
      rel = "",
      sizes = "",
    } = Object.fromEntries(tag.attrs.map((a) => [a.name, a.value]));
    if (!href) continue;
    if (tag.nodeName === "base" && !base) base = URL.parse(href, page) ?? page;
    if (tag.nodeName !== "link") continue;
    const tokens = rel.toLowerCase().split(/\s+/);
    const apple = tokens.some(
      (t) => t === "apple-touch-icon" || t === "apple-touch-icon-precomposed",
    );
    if (!apple && !tokens.includes("icon")) continue;
    const size = sizes
      .split(/\s+/)
      .reduce((max, s) => Math.max(max, s === "any" ? Infinity : parseInt(s) || 0), 0);
    candidates.push({ href, apple, size });
  }
  base ??= page;
  candidates.sort((a, b) => Number(b.apple) - Number(a.apple) || b.size - a.size);
  for (const { href } of candidates) {
    if (!URL.canParse(href, base)) continue;
    const url = new URL(href, base);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url.href;
  }
  return faviconUrl(site);
}

export async function resolveFavicon(site: Site, options: FetchOptions & { html?: string } = {}) {
  if (options.html !== undefined) return fromHtml(site, options.html);
  return (await fetchFavicon(site, options))?.url ?? null;
}

export async function faviconResponse(
  site: Site,
  options: FetchOptions & { fallback?: "initial" } = {},
) {
  const icon = await fetchFavicon(site, options);
  const headers = { "X-Content-Type-Options": "nosniff" };
  if (icon) return new Response(icon.bytes, { headers: { ...headers, "Content-Type": icon.type } });
  if (!options.fallback) return new Response(null, { status: 404 });
  const letter =
    siteUrl(site)
      .hostname.match(/[a-z0-9]/i)?.[0]
      .toUpperCase() ?? "?";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#334155"/><text x="32" y="46" text-anchor="middle" fill="white" font-family="sans-serif" font-size="40">' +
    letter +
    "</text></svg>";
  return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
}
