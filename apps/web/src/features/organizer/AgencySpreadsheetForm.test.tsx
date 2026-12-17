import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@traveler/i18n";
import { afterEach, expect, it, vi } from "vitest";
import { AgencySpreadsheetForm } from "./AgencySpreadsheetForm";

afterEach(() => vi.unstubAllGlobals());

const workbookType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function submitWorkbook(arrayBuffer: () => Promise<ArrayBuffer>) {
  const user = userEvent.setup();
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <AgencySpreadsheetForm tripId="test-trip" />
    </QueryClientProvider>,
  );
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("Missing file input");
  const file = new File(["fixture"], "rooming.xlsx", { type: workbookType });
  Object.defineProperty(file, "arrayBuffer", { value: arrayBuffer });
  await user.upload(input, file);
  await user.click(screen.getByRole("button", { name: /Télécharger/ }));
  return file;
}

it.each([
  {
    response: () =>
      Response.json({ error: "agency_rooming_sheet_missing" }, { status: 422 }),
    message: /L’onglet « SKI TRAIN HOTEL » est absent/,
  },
  {
    response: () => new Response("PAYLOAD_TOO_LARGE", { status: 413 }),
    message: /au maximum 4 Mo/,
  },
  {
    response: () => {
      throw new TypeError("Failed to fetch");
    },
    message: /L’envoi du modèle a échoué avant de recevoir une réponse/,
  },
])(
  "announces an upload failure after reading the workbook",
  async ({ response, message }) => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      response(),
    );
    vi.stubGlobal("fetch", fetchMock);
    const file = await submitWorkbook(
      async () => new Uint8Array([0x50, 0x4b]).buffer,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    const form = fetchMock.mock.calls[0]?.[1].body;
    expect(form).toBeInstanceOf(FormData);
    const uploaded = (form as FormData).get("file");
    expect(uploaded).not.toBe(file);
    expect(uploaded).toMatchObject({
      name: "rooming.xlsx",
      type: workbookType,
      size: 2,
    });
    if (!(uploaded instanceof File)) throw new Error("Missing uploaded file");
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(uploaded);
    });
    expect(new Uint8Array(bytes)).toEqual(new Uint8Array([0x50, 0x4b]));
  },
);

it("reports an unreadable local workbook before making a request", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  await submitWorkbook(async () => {
    throw new DOMException("Cannot read", "NotReadableError");
  });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Le navigateur n’a pas pu lire le fichier sélectionné/,
  );
  expect(fetchMock).not.toHaveBeenCalled();
});
