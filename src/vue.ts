import { computed, h, defineComponent, onMounted, ref, watch } from "vue";
import {
  checkHydratedImage,
  describe,
  type AvatarProps,
  type FaviconProps,
  type LogoProps,
  type ImageProps,
} from "./image.js";
export type { AvatarProps, FaviconProps, LogoProps };
function picture<T extends ImageProps>(name: string, keys: (keyof T & string)[]) {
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
export const Avatar = picture<AvatarProps>("Avatar", ["name", "src", "user", "alt", "size"]);
export const Favicon = picture<FaviconProps>("Favicon", ["url", "alt", "size", "provider"]);
export const Logo = picture<LogoProps>("Logo", [
  "src",
  "darkSrc",
  "domain",
  "alt",
  "background",
  "plate",
  "analysis",
  "size",
  "provider",
]);
