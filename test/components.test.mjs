import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const { window } = new JSDOM("<div></div>");
for (const key of ["window", "document", "Element", "HTMLElement", "SVGElement"])
  globalThis[key] = window[key];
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
    assert.match(root.querySelector("img").src, /github.com\/max.png/);
    await fail();
    assert.equal(root.textContent, "MG");
    await render(Avatar, { name: "Joy", src: "/new" });
    assert.equal(root.querySelector("img").getAttribute("src"), "/new");
    await render(Logo, {
      src: "/day",
      darkSrc: "/night",
      background: "#111",
      analysis: { opaqueEdges: false, luminance: [0] },
      alt: "Example",
    });
    assert.equal(root.querySelector("img").getAttribute("src"), "/night");
    assert.equal(root.firstChild.getAttribute("aria-label"), "Example");
    assert.equal(root.firstChild.style.backgroundColor, "");
    await fail();
    assert.equal(root.firstChild.style.backgroundColor, "rgb(255, 255, 255)");
    await render(Favicon, { url: "vite.dev", alt: "" });
    assert.equal(root.querySelector("img").src, "https://vite.dev/favicon.ico");
    assert.equal(root.firstChild.getAttribute("aria-hidden"), "true");
    vue?.unmount();
    react?.unmount();
  });
}
