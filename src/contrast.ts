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
export function isHex(hex: string) {
  return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(hex);
}
function brightness(hex: string) {
  if (!isHex(hex)) throw new TypeError("Expected #rgb or #rrggbb");
  const n = parseInt(hex.length === 4 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1), 16);
  return luminance(n >> 16, (n >> 8) & 255, n & 255);
}
export function logoStyle(
  analysis: Analysis | undefined,
  { background = "#fff", plate = "auto" }: { background?: string; plate?: Plate } = {},
): { backgroundColor?: string; borderRadius?: string } {
  if (plate === "auto") {
    if (!analysis || analysis.opaqueEdges || !analysis.luminance.length) return {};
    const bg = brightness(background);
    let current = 0,
      light = 0,
      dark = 0;
    for (const value of analysis.luminance) {
      if ((Math.max(value, bg) + 0.05) / (Math.min(value, bg) + 0.05) >= 3) current++;
      if (1.05 / (value + 0.05) >= 3) light++;
      if ((value + 0.05) / 0.05 >= 3) dark++;
    }
    if (current * 2 >= analysis.luminance.length) return {};
    if (current >= Math.max(light, dark)) return {};
    plate = light >= dark ? "light" : "dark";
  }
  return plate === "none"
    ? {}
    : { backgroundColor: plate === "light" ? "#fff" : "#000", borderRadius: "15%" };
}
