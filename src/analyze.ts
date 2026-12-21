import { luminance, type Analysis } from "./contrast.js";
export async function analyzeLogo(bytes: Uint8Array): Promise<Analysis> {
  const { default: sharp } = await import("sharp");
  const pixels = await sharp(bytes, { limitInputPixels: 16_777_216 })
    .resize(16, 16, { fit: "fill" })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer();
  const values: number[] = [];
  let edges = 0;
  for (let i = 0; i < 256; i++) {
    const a = pixels[4 * i + 3];
    if (a < 128) continue;
    if (a > 240 && (i < 16 || i >= 240 || i % 16 === 0 || i % 16 === 15)) edges++;
    values.push(luminance(pixels[4 * i], pixels[4 * i + 1], pixels[4 * i + 2]));
  }
  return { opaqueEdges: edges >= 54, luminance: values };
}
