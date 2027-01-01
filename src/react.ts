"use client";

import { createElement as h, useEffect, useRef, useState } from "react";
import {
  checkHydratedImage,
  describeAvatar,
  describeFavicon,
  describeLogo,
  type AvatarProps,
  type FaviconProps,
  type ImageDescription,
  type LogoProps,
} from "./image.js";
export type { AvatarProps, FaviconProps, LogoProps };
function Picture({ image }: { image: ImageDescription }) {
  const [index, next] = useState(0);
  const element = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const photo = element.current;
    checkHydratedImage(photo, () => {
      if (element.current === photo) next(1);
    });
  }, []);
  const { urls, style, alt, text, fit } = image;
  const src = urls[index];
  return h(
    "span",
    {
      style: style(src),
      role: alt ? "img" : undefined,
      "aria-label": alt || undefined,
      "aria-hidden": !alt || undefined,
    },
    src
      ? h("img", {
          key: src,
          ref: element,
          src,
          alt: "",
          style: { width: "100%", height: "100%", objectFit: fit },
          onError: () => next(index + 1),
        })
      : text,
  );
}
function render(image: ImageDescription) {
  return h(Picture, { key: JSON.stringify(image.urls), image });
}
export function Avatar(props: AvatarProps) {
  return render(describeAvatar(props));
}
export function Logo(props: LogoProps) {
  return render(describeLogo(props));
}
export function Favicon(props: FaviconProps) {
  return render(describeFavicon(props));
}
