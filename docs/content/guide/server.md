---
title: Download a favicon
description: Read a site's icon from HTML you already have, or download the image from a favicon provider and keep its MIME type.
navigation.order: 2
---

## Find an icon in HTML

```ts
import { resolveFavicon } from "unlogo/server";

const url = await resolveFavicon("https://example.com/docs/", {
  html: '<link rel="icon" href="icon.png">',
});
// https://example.com/docs/icon.png
```

Pass the page URL so relative links resolve correctly. Apple touch icons take priority, followed by the largest declared icon and finally `/favicon.ico`. Treat URLs from external HTML as untrusted. Without HTML, `resolveFavicon` tries Google and DuckDuckGo and returns the successful provider URL.

## Get the bytes

```ts
import { fetchFavicon } from "unlogo/server";

const icon = await fetchFavicon("github.com", { size: 64 });
if (icon) {
  console.log(icon.type, icon.bytes.length);
}
```

Keep `icon.type` with the bytes. A provider can return a JPEG even if you expected a PNG. If neither provider returns an image, the result is `null`.

Set `providers: ["duckduckgo"]` to use only DuckDuckGo. To try the parent domain when a subdomain has no icon, set `parentDomain: true`. Pass an `AbortSignal` as `signal` to cancel the request. Keep private hostnames out of requests to external providers.

## Serve an image from your own route

Use `createFaviconUrl` in the browser to point images at your app.

```ts
import { createFaviconUrl } from "unlogo";

const iconUrl = createFaviconUrl({ endpoint: "/icons" });
iconUrl("https://vite.dev/guide/"); // /icons/vite.dev?size=32
```

On the server, pass the hostname from `/icons/:hostname` and the validated size to `faviconResponse`.

```ts
import { faviconResponse } from "unlogo/server";

export function icon(hostname: string, size: number) {
  return faviconResponse(hostname, { size, fallback: "initial" });
}
```

If no provider finds the image, the response contains an SVG with the site's first letter. Omit `fallback` for a 404.

## Check a logo against a background

Install `sharp` for pixel analysis. Run the analysis once per logo, then reuse the result when your theme changes.

```ts
import { readFile } from "node:fs/promises";
import { analyzeLogo } from "unlogo/server";
import { logoStyle } from "unlogo";

const analysis = await analyzeLogo(await readFile("./brand.svg"));
const style = logoStyle(analysis, { background: "#171717" });
```

Use the style on the logo's container, or pass `analysis` and `background` to `Logo`. If a white or black background would improve poor contrast, unlogo adds one. Set `plate` to `light`, `dark` or `none` to override the choice.

## Latency and privacy

By default the second provider sees the hostname only if the first fails. Set `parallel: true` to ask both at once and prefer the first successful result in provider order. Responses over 64 KiB and remote SVGs are skipped.
