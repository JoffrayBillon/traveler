import { Readable } from "node:stream";
import ExcelJS from "exceljs";
import { expect, it } from "vitest";

it("streams a workbook written by ExcelJS when its metadata follows a worksheet", async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Fixture");
  sheet.addRow(["Nom", "Option"]);
  sheet.addRow(["Recette", "Ski"]);
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(
    Readable.from([buffer]),
    { sharedStrings: "cache" },
  );

  const rows: unknown[][] = [];
  for await (const worksheet of reader) {
    for await (const row of worksheet) {
      rows.push([row.getCell(1).value, row.getCell(2).value]);
    }
  }

  expect(rows).toEqual([
    ["Nom", "Option"],
    ["Recette", "Ski"],
  ]);
});
