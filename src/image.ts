import { avatar, faviconUrl, siteUrl, type Provider, type Site } from "./index.js";
import { logoStyle, isDark, isHex, type Analysis, type Plate } from "./contrast.js";
interface Common {
  size?: number;
  alt?: string;
}
export interface AvatarProps extends Common {
  name: string;
  src?: string;
  user?: string;
}
export interface FaviconProps extends Common {
  url: Site;
  provider?: Provider;
}
export interface LogoProps extends Common {
  src?: string;
  darkSrc?: string;
  domain?: Site;
  provider?: Provider;
  background?: string;
  analysis?: Analysis;
  plate?: Plate;
}
export interface ImageDescription {
  readonly urls: string[];
  readonly style: (src?: string) => Record<string, string | undefined>;
  readonly alt: string;
  readonly text: string;
  readonly fit: "cover" | "contain";
}

function boxStyle(size: number) {
  return {
    width: size + "px",
    height: size + "px",
    display: "inline-grid",
    placeItems: "center",
    verticalAlign: "middle",
  };
}

function uniqueUrls(sources: (string | undefined)[]) {
  return Array.from(new Set(sources.filter((s): s is string => !!s)));
}

function siteIcon(site: Site | undefined, size: number, provider: Provider | undefined) {
  let hostname = "";
  let url: string | undefined;
  try {
    if (site) {
      const parsed = siteUrl(site);
      hostname = parsed.hostname;
      url = faviconUrl(parsed, { size: size * 2, provider });
    }
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
  }
  return { hostname, url };
}

function initialOf(value: string) {
  return Array.from(value)[0]?.toUpperCase() || "?";
}

export function describeAvatar(props: AvatarProps): ImageDescription {
  const size = props.size ?? 32;
  const sources: (string | undefined)[] = [props.src];
  try {
    if (props.user) sources.push(avatar(props.user, size * 2));
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
  }
  const text = props.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => Array.from(p)[0])
    .join("");
  const style = { ...boxStyle(size), borderRadius: "50%", overflow: "hidden" };
  return {
    urls: uniqueUrls(sources),
    style: () => style,
    alt: props.alt ?? props.name ?? "",
    text: text.toUpperCase() || "?",
    fit: "cover",
  };
}

export function describeFavicon(props: FaviconProps): ImageDescription {
  const size = props.size ?? 16;
  const { hostname, url } = siteIcon(props.url, size, props.provider);
  const style = boxStyle(size);
  return {
    urls: url ? [url] : [],
    style: () => style,
    alt: props.alt ?? "",
    text: initialOf(props.alt || hostname),
    fit: "contain",
  };
}

export function describeLogo(props: LogoProps): ImageDescription {
  const size = props.size ?? 32;
  const background = props.background && isHex(props.background) ? props.background : undefined;
  const sources: (string | undefined)[] = [];
  if (props.darkSrc && background && isDark(background)) sources.push(props.darkSrc);
  sources.push(props.src);
  const { hostname, url } = siteIcon(props.domain, size, props.provider);
  sources.push(url);
  return {
    urls: uniqueUrls(sources),
    style: (src?: string) => ({
      ...boxStyle(size),
      ...logoStyle(
        src && src === props.src && (!props.background || background) ? props.analysis : undefined,
        { background, plate: props.plate },
      ),
    }),
    alt: props.alt ?? "",
    text: initialOf(props.alt || hostname),
    fit: "contain",
  };
}

export function checkHydratedImage(
  image: HTMLImageElement | null | undefined,
  onError: () => void,
) {
  if (!image?.complete || image.naturalWidth) return;
  if (image.decode) void image.decode().catch(onError);
  else onError();
}
