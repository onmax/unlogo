// @vitest-environment jsdom
import { test, expect } from "vitest";
const { h, createApp, ref, nextTick } = await import("vue");
const { createElement } = await import("react");
const { createRoot } = await import("react-dom/client");
const { flushSync } = await import("react-dom");
for (const framework of ["react", "vue"]) {
  const { Avatar, Favicon, Logo } = await import("../dist/" + framework + ".js");
  test(framework + " handles image failures and changes of identity", async () => {
    const root = document.createElement("div");
    const view = ref(null);
    const react = framework === "react" ? createRoot(root) : null;
    const vue = !react ? createApp(() => view.value) : null;
    vue?.mount(root);
    async function render(component, props) {
      if (react) flushSync(() => react.render(createElement(component, props)));
      else {
        view.value = h(component, props);
        await nextTick();
      }
    }
    async function fail() {
      flushSync(() => root.querySelector("img").dispatchEvent(new window.Event("error")));
      await nextTick();
    }
    await render(Avatar, { name: "Max Garcia", src: "/photo", user: "@max" });
    await fail();
    expect(root.querySelector("img").src).toMatch(/github.com\/max.png/);
    await fail();
    expect(root.textContent).toBe("MG");
    await render(Avatar, { name: "Joy", src: "/new" });
    expect(root.querySelector("img").getAttribute("src")).toBe("/new");
    await render(Logo, {
      src: "/day",
      darkSrc: "/night",
      background: "#111",
      analysis: { opaqueEdges: false, luminance: [0] },
      alt: "Example",
    });
    expect(root.querySelector("img").getAttribute("src")).toBe("/night");
    expect(root.firstChild.getAttribute("aria-label")).toBe("Example");
    expect(root.firstChild.style.backgroundColor).toBe("");
    await fail();
    expect(root.firstChild.style.backgroundColor).toBe("rgb(255, 255, 255)");
    await render(Favicon, { url: "vite.dev", alt: "" });
    expect(root.querySelector("img").src).toBe("https://vite.dev/favicon.ico");
    expect(root.firstChild.getAttribute("aria-hidden")).toBe("true");
    vue?.unmount();
    react?.unmount();
  });
}
