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
export type ImageProps = AvatarProps | FaviconProps | LogoProps;

export function describe(props: ImageProps) {
  const person = "name" in props;
  const mark = !person && !("url" in props);
  const size = props.size ?? ("url" in props ? 16 : 32);
  const label = person ? props.name : props.alt;
  const site = "url" in props ? props.url : mark ? props.domain : undefined;
  const sources: (string | undefined)[] = [];
  const background =
    mark && props.background && isHex(props.background) ? props.background : undefined;
  if (mark && props.darkSrc && background && isDark(background)) sources.push(props.darkSrc);
  if ("src" in props) sources.push(props.src);
  let hostname = "";
  try {
    if (person && props.user) sources.push(avatar(props.user, size * 2));
    if (site && !person) {
      const url = siteUrl(site);
      hostname = url.hostname;
      sources.push(faviconUrl(url, { size: size * 2, provider: props.provider }));
    }
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
  }
  const text = person
    ? props.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => Array.from(p)[0])
        .join("")
    : Array.from(label || hostname)[0];
  const urls = Array.from(new Set(sources.filter((s): s is string => !!s)));
  const style = (src?: string) => ({
    width: size + "px",
    height: size + "px",
    display: "inline-grid",
    placeItems: "center",
    verticalAlign: "middle",
    ...(person ? { borderRadius: "50%", overflow: "hidden" } : {}),
    ...(mark
      ? logoStyle(
          src && src === props.src && (!props.background || background)
            ? props.analysis
            : undefined,
          { background, plate: props.plate },
        )
      : {}),
  });
  return {
    urls,
    style,
    alt: props.alt ?? label ?? "",
    text: text?.toUpperCase() || "?",
    fit: person ? "cover" : "contain",
  } as const;
}

export function checkHydratedImage(
  image: HTMLImageElement | null | undefined,
  onError: () => void,
) {
  if (!image?.complete || image.naturalWidth) return;
  if (image.decode) void image.decode().catch(onError);
  else onError();
}
