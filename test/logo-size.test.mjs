import { test, expect } from "vitest";
import { logo } from "../dist/index.js";
test("logo keeps its 128 px default when size is passed as undefined", () => {
  const wrap = (size) => logo("github.com", { provider: "google", size });
  expect(wrap()).toBe("https://www.google.com/s2/favicons?domain=github.com&sz=128");
  expect(wrap(256)).toBe("https://www.google.com/s2/favicons?domain=github.com&sz=256");
});
