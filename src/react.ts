"use client";

import { createElement as h, useEffect, useRef, useState } from "react";
import {
  checkHydratedImage,
  describe,
  type AvatarProps,
  type FaviconProps,
  type LogoProps,
  type ImageProps,
} from "./image.js";
export type { AvatarProps, FaviconProps, LogoProps };
function Picture({ image }: { image: ReturnType<typeof describe> }) {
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
function render(props: ImageProps) {
  const image = describe(props);
  return h(Picture, { key: JSON.stringify(image.urls), image });
}
export function Avatar(props: AvatarProps) {
  return render(props);
}
export function Logo(props: LogoProps) {
  return render(props);
}
export function Favicon(props: FaviconProps) {
  return render(props);
}
