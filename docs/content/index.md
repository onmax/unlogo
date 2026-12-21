---
title: unlogo
description: Get a favicon from a URL, find a profile photo by username, or generate icons for your own site with Vite.
seo:
  title: unlogo · Favicons, avatars and logos
toc: false
---

## Playground

Paste a link. The browser requests `/favicon.ico` from that site and leaves out the path and query.

::example{name="FaviconPlayground" reset}
::

## Install

```sh pm
pnpm add unlogo
```

```ts
import { avatar, favicon, logo } from "unlogo";

favicon("https://github.com/onmax/unlogo"); // https://github.com/favicon.ico
avatar("@onmax"); // https://github.com/onmax.png?size=64
logo("vite.dev", { provider: "google" }); // Google URL with a 128 px size hint
```

Use the returned URL as an image’s `src`. If your input can be either an `@username` or a site, `iconOf(input)` picks `avatar` or `favicon` for you.

`favicon` (also exported as `faviconUrl`) and `logo` default to the site's own icon. You can choose `google` or `duckduckgo` as a provider. Google accepts a size hint, which defaults to 32 px for `favicon` and 128 px for `logo`.

To serve icons from your own route, import `createFaviconUrl` from `unlogo`. Calling `createFaviconUrl({ endpoint: "/icons" })("vite.dev")` returns `/icons/vite.dev?size=32`.

- [Server](/guide/server) — download the image or read icon links from HTML.
- [Vue and React](/guide/components) — show an image or fall back to initials.
- [Vite](/guide/vite) — generate your own site's icons from a single SVG.
