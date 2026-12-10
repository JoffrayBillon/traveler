import JSZip from "jszip";
import { expect, it } from "vitest";
import { withinWorkbookOutputBudget } from "./workbook-budget";

it("shares an actual output budget across streamed workbook entries", async () => {
  const archive = new JSZip();
  archive.file("xl/worksheets/sheet1.xml", "a".repeat(4_000));
  archive.file("xl/sharedStrings.xml", "b".repeat(5_000));
  const data = await archive.generateAsync({
    type: "arraybuffer",
    compression: "DEFLATE",
  });
  await expect(withinWorkbookOutputBudget(data, 9_000)).resolves.toBe(true);
  await expect(withinWorkbookOutputBudget(data, 8_999)).resolves.toBe(false);
});
