---
title: Generate site icons
description: Build the icons for your own Vite app from a local logo and add the corresponding links to the HTML head.
navigation.order: 3
---

## Install

```sh pm
pnpm add -D unlogo @vite-pwa/assets-generator
```

## Point Vite at your logo

```ts [vite.config.ts]
import { defineConfig } from "vite";
import { siteIcons } from "unlogo/vite";

export default defineConfig({
  plugins: [siteIcons({ logo: "./src/brand.svg" })],
});
```

Use a square image with a transparent background. Run your usual Vite build, then inspect `dist/index.html` for the SVG, ICO and Apple touch icon links. Existing icon links take priority.

To generate `manifest.webmanifest`, pass `manifest: { name: "Acme" }` alongside `logo`. An explicit `manifest.icons` list takes precedence.

If your app already generates icons with `vite-plugin-pwa`, choose one generator to avoid duplicate links.
