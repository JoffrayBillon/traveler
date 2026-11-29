import sharp from "sharp";
import { expect, it } from "vitest";
import { normalizeTripLogo } from "./normalize-trip-logo";

async function png(width: number, height: number) {
  const image = await sharp({
    create: { width, height, channels: 4, background: "#22554480" },
  })
    .png()
    .toBuffer();
  return new File([new Uint8Array(image)], "logo.png", { type: "image/png" });
}

it("normalizes a raster logo to a bounded WebP while preserving transparency", async () => {
  const result = await normalizeTripLogo(await png(768, 384));
  if (!result) throw new Error("Expected a normalized logo");
  expect(result.type).toBe("image/webp");
  expect(await sharp(await result.arrayBuffer()).metadata()).toMatchObject({
    format: "webp",
    width: 512,
    height: 256,
    hasAlpha: true,
  });
});

it("rejects a truncated PNG and an image that exceeds the input pixel limit", async () => {
  const signature = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]);
  await expect(
    normalizeTripLogo(new File([signature], "truncated.png")),
  ).resolves.toBe(null);
  await expect(normalizeTripLogo(await png(4097, 4096))).resolves.toBe(null);
});
