import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { TransportGroup } from "@traveler/api/transport/transport.types";
import "@traveler/i18n";
import { afterEach, expect, it, vi } from "vitest";
import { TransportGroupEditor } from "./TransportGroupEditor";

afterEach(() => vi.unstubAllGlobals());

it("moves an added shuttle before an existing return flight", {
  timeout: 10_000,
}, async () => {
  const user = userEvent.setup();
  const segment = {
    departureAt: null,
    arrivalAt: null,
    serviceReference: null,
  };
  const group: TransportGroup = {
    id: "group",
    tripId: "trip",
    name: "Paris",
    sourceCity: "Paris",
    normalizedCity: "paris",
    isDraft: false,
    outboundMeetingAt: null,
    outboundMeetingPlace: null,
    returnMeetingAt: null,
    returnMeetingPlace: null,
    travelers: [],
    segments: [
      {
        ...segment,
        id: "outbound",
        direction: "outbound",
        mode: "flight",
        origin: "Paris",
        destination: "Chambéry",
      },
      {
        ...segment,
        id: "return",
        direction: "return",
        mode: "flight",
        origin: "Chambéry",
        destination: "Paris",
      },
    ],
  };
  const fetchMock = vi.fn(async (_url: string, _options?: RequestInit) =>
    Response.json({ ok: true }),
  );
  const onClose = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TransportGroupEditor
        tripId="trip"
        group={group}
        onClose={onClose}
        onMessage={vi.fn()}
      />
    </QueryClientProvider>,
  );

  await user.click(screen.getByRole("button", { name: /Ajouter.*retour/i }));
  await user.click(screen.getByRole("button", { name: /Mode de transport/ }));
  await user.click(screen.getByRole("option", { name: "Navette" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Départ de" }), {
    target: { value: "Hôtel" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Destination" }), {
    target: { value: "Chambéry" },
  });

  await user.click(screen.getByRole("button", { name: "Monter cette étape" }));
  expect(
    screen.getAllByRole("button", { name: /^Retour · (Navette|Avion)/ })[0],
  ).toHaveTextContent("Navette");
  await user.click(screen.getByRole("button", { name: /^Retour · Navette/ }));
  expect(screen.queryByRole("textbox", { name: "Destination" })).toBeNull();
  screen.getByRole("button", { name: /^Retour · Navette/ }).focus();
  await user.keyboard("{Enter}");
  const [departureDay] = screen.getAllByRole("spinbutton", {
    name: /Date et heure de départ/,
  });
  if (!departureDay) throw new Error("Missing departure date field");
  // React Aria gives editable date segments the textbox role on iOS.
  departureDay.setAttribute("role", "textbox");
  departureDay.focus();
  await user.paste("21/02/2027\t18h45");
  const setData = vi.fn();
  fireEvent.copy(departureDay, { clipboardData: { setData } });
  expect(setData).toHaveBeenCalledWith("text/plain", "21/02/2027 18:45");
  const dates = screen.getByRole("button", {
    name: /calendrier · Date et heure d’arrivée/,
  });
  await user.click(dates);
  const calendar = screen.getByRole("dialog");
  expect(within(calendar).getByRole("grid")).toHaveAccessibleName(
    /février 2027/i,
  );
  await waitFor(() => expect(document.activeElement).toHaveTextContent(/^21$/));
  await user.keyboard("{Escape}");
  screen
    .getAllByRole("spinbutton", { name: /Date et heure d’arrivée/ })[0]
    ?.focus();
  await user.paste("20/02/2027 20:10");
  await user.click(screen.getByRole("button", { name: /^Retour · Navette/ }));
  await user.click(screen.getByRole("button", { name: "Enregistrer" }));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(/Vérifiez les dates/);
  expect(
    screen.getByText("La date d’arrivée doit être le jour du départ ou après."),
  ).toBeVisible();
  screen
    .getAllByRole("spinbutton", { name: /Date et heure d’arrivée/ })[0]
    ?.focus();
  await user.paste("2027-02-22 07:10");
  await user.click(screen.getByRole("button", { name: "Enregistrer" }));
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  const options = fetchMock.mock.calls[0]?.[1];
  expect(options?.method).toBe("PUT");
  expect(JSON.parse(String(options?.body)).segments).toMatchObject([
    { id: "outbound", direction: "outbound", mode: "flight" },
    {
      direction: "return",
      mode: "shuttle",
      origin: "Hôtel",
      destination: "Chambéry",
      departureAt: "2027-02-21T18:45",
      arrivalAt: "2027-02-22T07:10",
    },
    { id: "return", direction: "return", mode: "flight" },
  ]);
});
