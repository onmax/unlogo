export type Site = string | URL;
export type Provider = "origin" | "google" | "duckduckgo";
export interface IconOptions {
  size?: number;
  provider?: Provider;
}

export function siteUrl(site: Site) {
  if (site instanceof URL && /^https?:$/.test(site.protocol) && !site.username && !site.password)
    return site;
  const text = String(site).trim();
  if (!text || /^[/?#]/.test(text)) throw new TypeError("Expected a hostname or HTTP URL");
  const url = new URL(
    /^[a-z][\w+.-]*:/i.test(text) && !/^[\w.-]+:\d+(?:[/?#]|$)/.test(text)
      ? text
      : "https://" + text,
  );
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
    throw new TypeError("Expected an HTTP URL without credentials");
  return url;
}

export function faviconUrl(site: Site, { size = 32, provider = "origin" }: IconOptions = {}) {
  const url = siteUrl(site);
  if (provider === "origin") return url.origin + "/favicon.ico";
  const name = url.hostname.replace(/\.+$/, "");
  if (
    !name.includes(".") ||
    name === "home.arpa" ||
    /^(?:[0-9.]+|\[.*\])$|\.(?:local|localhost|internal|test|invalid|home\.arpa|onion|example)$/i.test(
      name,
    )
  )
    throw new TypeError("Expected a public hostname");
  const host = encodeURIComponent(name);
  return provider === "google"
    ? "https://www.google.com/s2/favicons?domain=" + host + "&sz=" + size
    : "https://icons.duckduckgo.com/ip3/" + host + ".ico";
}
export { faviconUrl as favicon };
export function createFaviconUrl({ endpoint }: { endpoint: string }) {
  return (site: Site, { size = 32 }: { size?: number } = {}) =>
    endpoint.replace(/\/$/, "") +
    "/" +
    encodeURIComponent(siteUrl(site).hostname) +
    "?size=" +
    size;
}
export function avatar(user: string, size = 64) {
  const match = /^([a-z][a-z\d-]*):(.+)$/i.exec(user);
  const provider = match?.[1].toLowerCase() ?? "github";
  const login = encodeURIComponent(match?.[2] ?? user.replace(/^@/, ""));
  if (!login || login === "." || login === "..") throw new TypeError("Expected a username");
  return provider === "github"
    ? "https://github.com/" + login + ".png?size=" + size
    : "https://unavatar.io/" + provider + "/" + login + "?fallback=false";
}
export function logo(site: Site, options: IconOptions = {}) {
  return faviconUrl(site, { ...options, size: options.size ?? 128 });
}
export function iconOf(value: Site) {
  return typeof value === "string" && value.startsWith("@") ? avatar(value) : faviconUrl(value);
}
export { logoStyle, type Analysis, type Plate } from "./contrast.js";
