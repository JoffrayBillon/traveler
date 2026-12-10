import JSZip from "jszip";

export const maxWorkbookFileBytes = 4 * 1024 * 1024;
export const maxWorkbookOutputBytes = 20 * 1024 * 1024;

export async function withinWorkbookOutputBudget(
  data: ArrayBuffer,
  remaining = maxWorkbookOutputBytes,
) {
  // ExcelJS uses the same JSZip version to load the checked workbook.
  const archive = await JSZip.loadAsync(data);
  for (const entry of Object.values(archive.files)) {
    if (entry.dir) continue;
    const withinBudget = await new Promise<boolean>((resolve, reject) => {
      const stream = entry.nodeStream();
      stream.on("data", (chunk: Uint8Array) => {
        remaining -= chunk.byteLength;
        if (remaining < 0) {
          stream.pause();
          resolve(false);
        }
      });
      stream.on("end", () => resolve(true));
      stream.on("error", reject);
    });
    if (!withinBudget) return false;
  }
  return true;
}
