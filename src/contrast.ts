export type Plate = "none" | "light" | "dark" | "auto";
export interface Analysis {
  opaqueEdges: boolean;
  luminance: number[];
}
export function luminance(r: number, g: number, b: number) {
  const linear = (v: number) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}
export function isDark(background: string) {
  return brightness(background) < 0.18;
}
function brightness(hex: string) {
  if (!/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex)) throw new TypeError("Expected #rgb or #rrggbb");
  const n = parseInt(hex.length === 4 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1), 16);
  return luminance(n >> 16, (n >> 8) & 255, n & 255);
}
export function logoStyle(
  analysis: Analysis | undefined,
  { background = "#fff", plate = "auto" }: { background?: string; plate?: Plate } = {},
): { backgroundColor?: string; borderRadius?: string } {
  if (plate === "auto") {
    if (!analysis || analysis.opaqueEdges || !analysis.luminance.length) return {};
    const score = (bg: number) =>
      analysis.luminance.filter((v) => (Math.max(v, bg) + 0.05) / (Math.min(v, bg) + 0.05) >= 3)
        .length;
    const current = score(brightness(background));
    if (current * 2 >= analysis.luminance.length) return {};
    const light = score(1),
      dark = score(0);
    if (current >= Math.max(light, dark)) return {};
    plate = light >= dark ? "light" : "dark";
  }
  return plate === "none"
    ? {}
    : { backgroundColor: plate === "light" ? "#fff" : "#000", borderRadius: "15%" };
}
