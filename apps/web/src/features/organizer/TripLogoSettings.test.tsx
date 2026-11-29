import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useCurrentTravelerQuery } from "@traveler/api/auth/queries";
import { queryKeys } from "@traveler/api/query-keys";
import "@traveler/i18n";
import type { TravelerProfile } from "@traveler/types/profile";
import { afterEach, expect, it, vi } from "vitest";
import { TripLogoSettings } from "./TripLogoSettings";

afterEach(() => vi.unstubAllGlobals());

function Settings() {
  const { data } = useCurrentTravelerQuery();
  return (
    <TripLogoSettings tripId="ski" logoVersion={data?.trips[0]?.logoVersion} />
  );
}

it("uploads and removes a logo for the selected trip without changing the other trip", async () => {
  const user = userEvent.setup();
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  let version: string | null = null;
  const profile = (): TravelerProfile => ({
    user: { id: "manager", name: "Alex Test", email: "alex@example.test" },
    trips: [
      { tripId: "ski", tripName: "Ski", role: "manager", logoVersion: version },
      {
        tripId: "summer",
        tripName: "Été",
        role: "manager",
        logoVersion: "summer-logo",
      },
    ],
  });
  const fetchMock = vi.fn((path: string, options: RequestInit) => {
    if (path === "/api/me") return Promise.resolve(Response.json(profile()));
    if (options.method === "PUT") {
      const body = options.body;
      expect(body).toBeInstanceOf(FormData);
      const file = (body as FormData).get("file");
      if (file instanceof File && file.size > 2 * 1024 * 1024)
        return Promise.resolve(
          Response.json({ error: "trip_logo_too_large" }, { status: 413 }),
        );
      expect(file).toMatchObject({
        name: "logo.png",
      });
      version = "new-logo";
    } else {
      expect(options.method).toBe("DELETE");
      version = null;
    }
    return Promise.resolve(Response.json({ logoVersion: version }));
  });
  vi.stubGlobal("fetch", fetchMock);
  client.setQueryData(queryKeys.me, profile());
  const { container } = render(
    <QueryClientProvider client={client}>
      <Settings />
    </QueryClientProvider>,
  );

  const upload = screen.getByRole("button", { name: "Importer un logo" });
  upload.focus();
  await user.keyboard("{Enter}");
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("FileTrigger did not render its input.");
  await user.upload(
    input,
    new File(["image"], "logo.png", { type: "image/png" }),
  );
  expect(
    await screen.findByRole("img", { name: "Logo actuel du voyage" }),
  ).toHaveAttribute("src", "/api/trips/ski/logo?v=new-logo");
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/trips/ski/logo",
    expect.objectContaining({ method: "PUT" }),
  );

  await user.upload(
    input,
    new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.png", {
      type: "image/png",
    }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "L’image dépasse 2",
  );
  expect(
    screen.getByRole("img", { name: "Logo actuel du voyage" }),
  ).toHaveAttribute("src", "/api/trips/ski/logo?v=new-logo");

  await user.click(screen.getByRole("button", { name: "Supprimer le logo" }));
  await waitFor(() =>
    expect(
      screen.queryByRole("img", { name: "Logo actuel du voyage" }),
    ).not.toBeInTheDocument(),
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Importer un logo" }),
    ).toHaveFocus(),
  );
  expect(fetchMock).toHaveBeenCalledWith(
    "/api/trips/ski/logo",
    expect.objectContaining({ method: "DELETE" }),
  );
  expect(
    client.getQueryData<TravelerProfile>(queryKeys.me)?.trips[1]?.logoVersion,
  ).toBe("summer-logo");
});
