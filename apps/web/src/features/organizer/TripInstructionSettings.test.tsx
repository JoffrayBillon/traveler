import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TripInstructions } from "@traveler/features/trips/TripInstructions";
import "@traveler/i18n";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TripInstructionSettings } from "./TripInstructionSettings";

beforeEach(() => {
  // jsdom has no layout metrics for the text selection.
  Object.defineProperties(Range.prototype, {
    getClientRects: { configurable: true, value: () => [new DOMRect()] },
    getBoundingClientRect: { configurable: true, value: () => new DOMRect() },
  });
});

afterEach(() => {
  Reflect.deleteProperty(Range.prototype, "getClientRects");
  Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  vi.unstubAllGlobals();
});

it("preserves drafts across failed saves and publishes, reorders and removes instructions", {
  timeout: 10_000,
}, async () => {
  const user = userEvent.setup();
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let published = {
    version: 0,
    instructions: [
      { id: "first", message: "Prenez vos **gants**.", important: false },
    ],
  };
  let nextFailure: "network" | "conflict" | null = null;
  const submittedVersions: number[] = [];
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    if (init.method === "PUT") {
      const request = JSON.parse(String(init.body)) as typeof published;
      submittedVersions.push(request.version);
      if (nextFailure === "network") {
        nextFailure = null;
        throw new TypeError("Network unavailable");
      }
      if (nextFailure === "conflict") {
        nextFailure = null;
        published = { ...published, version: 3 };
        return Response.json(
          { error: "trip_instructions_changed" },
          { status: 409 },
        );
      }
      published = {
        version: request.version + 1,
        instructions: request.instructions,
      };
    }
    return Response.json(published);
  });
  vi.stubGlobal("fetch", fetchMock);
  render(
    <QueryClientProvider client={client}>
      <TripInstructionSettings tripId="ski" />
      <TripInstructions tripId="ski" />
    </QueryClientProvider>,
  );
  const traveler = within(
    await screen.findByRole("region", { name: "Instructions" }),
  );
  expect(traveler.getByText("Prenez vos **gants**.")).toBeVisible();
  const editor = await screen.findByRole("textbox", { name: "Message" });
  expect(editor).toHaveAttribute("contenteditable", "true");
  editor.focus();
  await user.type(editor, "Rendez-vous à 7 h. ", { skipClick: true });
  expect(published.version, "typing").toBe(0);
  await user.click(
    screen.getByRole("button", { name: "Ajouter ou modifier un lien" }),
  );
  const linkDialog = within(screen.getByRole("dialog"));
  expect(published.version, "opening").toBe(0);
  const linkText = linkDialog.getByRole("textbox", { name: "Texte du lien" });
  await user.type(linkText, "   ");
  const address = linkDialog.getByRole("textbox", { name: "Adresse du lien" });
  await user.type(address, "mailto:test@example.test");
  await user.click(linkDialog.getByRole("button", { name: "Insérer le lien" }));
  expect(published.version, "invalid link").toBe(0);
  expect(
    linkDialog.getByText(
      "Entre une adresse qui commence par https:// ou http://.",
    ),
  ).toBeVisible();
  await user.clear(address);
  await user.type(address, "https://example.test/gare");
  await user.click(linkDialog.getByRole("button", { name: "Insérer le lien" }));
  expect(
    linkDialog.getByText("Saisis le texte à afficher pour ce lien."),
  ).toBeVisible();
  await user.clear(linkText);
  await user.type(linkText, "Voir la gare");
  await user.click(linkDialog.getByRole("button", { name: "Insérer le lien" }));
  expect(published.version, "valid link").toBe(0);
  expect(
    within(editor).getByRole("link", { name: "Voir la gare" }),
  ).toHaveAttribute("href", "https://example.test/gare");
  await user.click(screen.getByRole("checkbox", { name: "Important" }));
  expect(fetchMock.mock.calls.some(([, init]) => init.method === "PUT")).toBe(
    false,
  );
  nextFailure = "network";
  await user.click(screen.getByRole("button", { name: "Publier" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Impossible d’enregistrer/,
  );
  expect(editor).toHaveTextContent("Rendez-vous à 7 h.");
  expect(
    screen.queryByText("Instructions mises à jour."),
  ).not.toBeInTheDocument();
  nextFailure = "conflict";
  await user.click(screen.getByRole("button", { name: "Publier" }));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      /ont changé entre-temps/,
    ),
  );
  expect(editor).toHaveTextContent("Rendez-vous à 7 h.");
  await user.click(screen.getByRole("button", { name: "Publier" }));
  expect(await traveler.findByText("Rendez-vous à 7 h.")).toBeVisible();
  expect(traveler.getByRole("link", { name: "Voir la gare" })).toHaveAttribute(
    "href",
    "https://example.test/gare",
  );
  expect(published.instructions[1]).toHaveProperty("format", "markdown");
  expect(submittedVersions).toEqual([0, 0, 3]);
  expect(traveler.getByText("Important")).toBeVisible();
  const dragHandle = screen.getByRole("button", {
    name: "Réordonner le message 2",
  });
  expect(dragHandle).toBeEnabled();
  const moveUp = screen.getByRole("button", { name: "Monter le message 2" });
  moveUp.focus();
  await user.keyboard("{Enter}");
  await waitFor(() =>
    expect(traveler.getAllByRole("listitem")[0]).toHaveTextContent(
      "Rendez-vous à 7 h.",
    ),
  );
  await user.click(
    screen.getByRole("button", { name: "Supprimer le message 2" }),
  );
  await waitFor(() =>
    expect(traveler.getAllByRole("listitem")).toHaveLength(1),
  );
  expect(traveler.queryByText("Prenez vos **gants**.")).not.toBeInTheDocument();
});
