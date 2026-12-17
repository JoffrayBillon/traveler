import { bodyLimit } from "hono/body-limit";
import { maxWorkbookFileBytes } from "../source-import/workbook-budget";

export const workbookUploadLimit = bodyLimit({
  // Allow the multipart framing and import mappings in addition to the file.
  maxSize: maxWorkbookFileBytes + 1024 * 1024,
  onError: (context) =>
    context.json({ error: "import_file_size_not_allowed" }, 413),
});
