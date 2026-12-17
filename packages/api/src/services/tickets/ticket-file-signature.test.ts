import sharp from "sharp";
import { expect, it } from "vitest";
import { hasTicketFileSignature } from "./ticket-file-signature";

it("allows only matching PDF, JPEG and PNG signatures", async () => {
  const image = sharp({
    create: { width: 1, height: 1, channels: 3, background: "#fff" },
  });
  const jpeg = new Uint8Array(await image.clone().jpeg().toBuffer());
  const png = new Uint8Array(await image.png().toBuffer());
  const pdf = new File(["%PDF-1.4\n% synthetic ticket"], "fixture.pdf", {
    type: "application/pdf",
  });
  await expect(hasTicketFileSignature(pdf)).resolves.toBe(true);
  await expect(
    hasTicketFileSignature(
      new File([jpeg], "fixture.jpg", { type: "image/jpeg" }),
    ),
  ).resolves.toBe(true);
  await expect(
    hasTicketFileSignature(
      new File([png], "fixture.png", { type: "image/png" }),
    ),
  ).resolves.toBe(true);
  await expect(
    hasTicketFileSignature(
      new File([png], "fixture.jpg", { type: "image/jpeg" }),
    ),
  ).resolves.toBe(false);
  await expect(
    hasTicketFileSignature(
      new File([png.slice(0, 4)], "fixture.png", { type: "image/png" }),
    ),
  ).resolves.toBe(false);
  await expect(
    hasTicketFileSignature(
      new File([png], "fixture.png", { type: "application/octet-stream" }),
    ),
  ).resolves.toBe(false);
});
