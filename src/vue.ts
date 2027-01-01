import { computed, h, defineComponent, onMounted, ref, watch } from "vue";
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
function picture<T extends object>(
  name: string,
  keys: (keyof T & string)[],
  describe: (props: T) => ImageDescription,
) {
  return defineComponent(
    (props: T) => {
      const index = ref(0);
      const image = computed(() => describe(props));
      const element = ref<HTMLImageElement>();
      watch(
        () => JSON.stringify(image.value.urls),
        () => {
          index.value = 0;
        },
      );
      onMounted(() => {
        const photo = element.value;
        checkHydratedImage(photo, () => {
          if (element.value === photo) index.value = 1;
        });
      });
      return () => {
        const { urls, style, alt, text, fit } = image.value;
        const src = urls[index.value];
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
                onError: () => {
                  if (urls[index.value] === src) index.value++;
                },
              })
            : text,
        );
      };
    },
    { name, props: keys },
  );
}
export const Avatar = /* @__PURE__ */ picture<AvatarProps>(
  "Avatar",
  ["name", "src", "user", "alt", "size"],
  describeAvatar,
);
export const Favicon = /* @__PURE__ */ picture<FaviconProps>(
  "Favicon",
  ["url", "alt", "size", "provider"],
  describeFavicon,
);
export const Logo = /* @__PURE__ */ picture<LogoProps>(
  "Logo",
  ["src", "darkSrc", "domain", "alt", "background", "plate", "analysis", "size", "provider"],
  describeLogo,
);
