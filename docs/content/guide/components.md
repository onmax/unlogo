---
title: Vue and React
description: Show initials when a profile photo fails and choose a logo for a dark background.
navigation.order: 1
---

Try changing the name. The avatar uses the first letters of up to two words when a photo is missing.

::example{name="AvatarPlayground" reset}
::

## Vue

```vue
<script setup>
import { Avatar, Favicon, Logo } from "unlogo/vue";
</script>

<template>
  <Avatar user="@onmax" name="Maxi" :size="32" />
  <Favicon url="github.com" alt="" :size="16" /> GitHub
  <Logo src="/brand.svg" dark-src="/light.svg" background="#171717" alt="Acme" />
</template>
```

## React

```jsx
import { Avatar } from "unlogo/react";

export function Author({ name, photo }) {
  return <Avatar name={name} src={photo} size={32} />;
}
```

The components take the same props in both frameworks. Use `darkSrc` in JSX.

## Choosing an image

- **Avatar** uses a photo URL or a username. Use `@onmax` for GitHub or `provider:name` for another service through unavatar.io.
- **Favicon** takes a URL or domain. Pass an empty `alt` when the adjacent text already names the site.
- **Logo** accepts your own `src` or a `domain` for a site's icon. Pass a hex `background` color (`#rgb` or `#rrggbb`) to select `darkSrc` on dark surfaces. To add a contrasting background, pass the result of `analyzeLogo` from `unlogo/server` as `analysis`.

For server rendering, use the same background on the server and the first client render. If the theme comes from the browser, update the background after mounting. CSS variables cannot be resolved from a string.

Pass a PNG, WebP or SVG to `analyzeLogo`. Sharp cannot decode ICO files directly.
