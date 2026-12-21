# 🖼️ unlogo

[![npm](https://comark-ui.onmax.me/badge.svg?source=npm-version&package=unlogo&label=unlogo&icon=npm)](https://www.npmjs.com/package/unlogo)
[![CI](https://comark-ui.onmax.me/badge.svg?source=github-actions&repository=onmax%2Funlogo&workflow=ci.yml&icon=github)](https://github.com/onmax/unlogo/actions/workflows/ci.yml)

Show a site's favicon, a person's avatar or a logo on a light or dark background.

```sh
pnpm add unlogo
```

```ts
import { avatar, favicon, logo } from "unlogo";

favicon("https://vite.dev/guide/"); // https://vite.dev/favicon.ico
avatar("@onmax"); // https://github.com/onmax.png?size=64
logo("github.com", { provider: "google" }); // Google URL with a 128 px size hint
```

These functions return URLs. The browser requests the image when you use it.
By default, `favicon` and `logo` point to the site's own `/favicon.ico`.

## Vue and React

```vue
<script setup>
import { Avatar, Favicon, Logo } from "unlogo/vue";
</script>

<template>
  <Favicon url="vite.dev" alt="" /> Vite
  <Avatar user="@onmax" name="Maxi" />
  <Logo src="/mark.svg" dark-src="/light.svg" background="#171717" alt="Acme" />
</template>
```

In React, import from `unlogo/react` and use `darkSrc`.
[Component props](https://onmax.github.io/unlogo/guide/components)

## Download an icon

```ts
import { fetchFavicon } from "unlogo/server";

const icon = await fetchFavicon("vite.dev");
if (icon) console.log(icon.type, icon.bytes.length);
```

This sends the hostname to Google, then DuckDuckGo if needed. If you already have the page HTML, [read its icon links locally](https://onmax.github.io/unlogo/guide/server).

## Generate your own site icons

Install `@vite-pwa/assets-generator` as a dev dependency and add the [Vite plugin](https://onmax.github.io/unlogo/guide/vite).

```ts
import { siteIcons } from "unlogo/vite";

export default { plugins: [siteIcons({ logo: "./src/brand.svg" })] };
```

## Playground

[Try a URL](https://onmax.github.io/unlogo/) · [Try an avatar](https://onmax.github.io/unlogo/guide/components)

From a checkout, run `pnpm install && pnpm build`, then `pnpm --dir docs install && pnpm --dir docs dev`.

[MIT](LICENSE)
