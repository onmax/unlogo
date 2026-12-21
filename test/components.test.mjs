// @vitest-environment jsdom
import { test, expect, vi } from "vitest";
const { h, createApp, createSSRApp, ref, nextTick } = await import("vue");
const { createElement } = await import("react");
const { createRoot, hydrateRoot } = await import("react-dom/client");
const { flushSync } = await import("react-dom");
for (const framework of ["react", "vue"]) {
  const { Avatar, Favicon, Logo } = await import("../dist/" + framework + ".js");
  test(framework + " recovers a failed server-rendered photo on hydration", async () => {
    const root = document.createElement("div");
    const props = { name: "Ana Ruiz", src: "/gone", user: "ana" };
    const react = framework === "react";
    const view = react ? createElement(Avatar, props) : h(Avatar, props);
    root.innerHTML = react
      ? (await import("react-dom/server")).renderToString(view)
      : await (await import("@vue/server-renderer")).renderToString(view);
    const photo = root.querySelector("img");
    Object.defineProperty(photo, "complete", { value: true });
    photo.dispatchEvent(new Event("error"));
    const app = react ? hydrateRoot(root, view) : createSSRApp(Avatar, props);
    if (!react) app.mount(root);
    try {
      await vi.waitFor(() =>
        expect(root.querySelector("img")?.getAttribute("src")).toBe(
          "https://github.com/ana.png?size=64",
        ),
      );
    } finally {
      app.unmount();
    }
  });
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
    await render(Favicon, { url: "vite.dev", provider: "google" });
    await render(Favicon, { url: "localhost", provider: "origin" });
    expect(root.querySelector("img").src).toBe("https://localhost/favicon.ico");
    await render(Favicon, { url: "printer.home.arpa", provider: "google" });
    expect(root.textContent).toBe("P");
    await render(Logo, {
      src: "/day",
      darkSrc: "/night",
      background: "var(--bg)",
      analysis: { opaqueEdges: false, luminance: [0] },
    });
    expect(root.querySelector("img").getAttribute("src")).toBe("/day");
    expect(root.firstChild.style.backgroundColor).toBe("");
    vue?.unmount();
    react?.unmount();
  });
}
