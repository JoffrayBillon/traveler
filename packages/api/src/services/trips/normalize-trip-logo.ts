import { Buffer } from "node:buffer";

const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);
const maximumLogoSide = 512;
const maximumInputPixels = 16_000_000;

export async function normalizeTripLogo(file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const isSupported =
    bytes.subarray(0, 8).equals(pngSignature) ||
    bytes.subarray(0, 3).equals(jpegSignature) ||
    (bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP");
  if (!isSupported) return null;

  const { default: sharp } = await import("sharp");
  try {
    const image = await sharp(bytes, {
      failOn: "warning",
      limitInputPixels: maximumInputPixels,
    })
      .autoOrient()
      .resize({
        width: maximumLogoSide,
        height: maximumLogoSide,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ lossless: true })
      .toBuffer();
    return new File([new Uint8Array(image)], "trip-logo.webp", {
      type: "image/webp",
    });
  } catch {
    return null;
  }
}
