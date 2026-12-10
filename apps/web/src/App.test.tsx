import { focusManager } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { queryClient } from "@traveler/api/query-client";
import { queryKeys } from "@traveler/api/query-keys";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

function mockResponse(
  status: number,
  body: unknown = {},
  headers = new Headers(),
) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers,
  };
}

beforeEach(() => {
  queryClient.clear();
  window.localStorage.clear();
  window.history.pushState({}, "", "/");
  window.localStorage.removeItem("traveler-theme");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockResponse(401)));
});

afterEach(() => {
  vi.useRealTimers();
  focusManager.setFocused(undefined);
  vi.unstubAllGlobals();
});

describe("application shell", () => {
  it("links to privacy information and focuses its heading without signing in", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(document.title).toBe("Connexion · Traveler");

    const legalLink = screen.getByRole("link", {
      name: "Mentions légales et confidentialité",
    });
    legalLink.focus();
    await user.keyboard("{Enter}");

    const heading = await screen.findByRole("heading", {
      name: "Mentions légales et confidentialité",
      level: 1,
    });
    expect(window.location.pathname).toBe("/mentions-legales");
    await waitFor(() => expect(heading).toHaveFocus());
    expect(document.title).toBe(
      "Mentions légales et confidentialité · Traveler",
    );
    expect(
      screen.getByText(/90 jours.+supprime les données personnelles/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /contactez l’organisateur de votre voyage par le canal/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/droit d’introduire une réclamation auprès de la CNIL/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/reçoit le fichier de répartition des chambres/i),
    ).toHaveTextContent(/contacts d’urgence restent dans Traveler/i);
    expect(
      screen.getByText(
        /fonctions de Traveler sont configurées pour s’exécuter à Paris/i,
      ),
    ).toHaveTextContent(/Turso héberge la base de données/i);
    expect(
      screen.getByText(/copies déjà téléchargées ou transmises/i),
    ).toHaveTextContent(/demander leur effacement/i);
    const linkDestinations = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(linkDestinations).not.toContainEqual(
      expect.stringMatching(
        /cnil\.fr\/fr\/(?:adresser-une-plainte|plaintes)\b/,
      ),
    );
  });

  it("previews a sign-in link without redeeming it or sending mail", async () => {
    window.history.pushState(
      {},
      "",
      "/sign-in/confirm#token=synthetic-token&callbackURL=%2Ftrips",
    );
    const fetchMock = vi
      .fn()
      .mockImplementation((url: string) =>
        Promise.resolve(
          url === "/api/auth/magic-link/preview"
            ? mockResponse(200, { firstName: "Mina", lastName: "Manager" })
            : mockResponse(401),
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    expect(
      await screen.findByText("Êtes-vous bien Mina Manager ?"),
    ).toBeInTheDocument();
    expect(document.title).toBe("Confirmer votre connexion · Traveler");
    const button = screen.getByRole("button", { name: "Oui, me connecter" });
    const form = button.closest("form");
    expect(form).toHaveAttribute("method", "post");
    expect(form).toHaveAttribute("action", "/api/auth/magic-link/verify");
    expect(form?.querySelector('[name="token"]')).toHaveValue(
      "synthetic-token",
    );
    expect(form?.querySelector('[name="callbackURL"]')).toHaveValue("/trips");
    expect(
      fetchMock.mock.calls.every(
        ([url]) => url === "/api/me" || url === "/api/auth/magic-link/preview",
      ),
    ).toBe(true);
  });

  it("shows an expired link without automatically requesting another email", async () => {
    window.history.pushState({}, "", "/sign-in/confirm#token=expired-token");
    const fetchMock = vi
      .fn()
      .mockImplementation((url: string) =>
        Promise.resolve(
          mockResponse(url === "/api/auth/magic-link/preview" ? 410 : 401),
        ),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ce lien a expiré",
    );
    expect(
      screen.queryByRole("button", { name: "Oui, me connecter" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Demander un nouveau lien" }),
    ).toHaveAttribute("href", "/");
    expect(
      fetchMock.mock.calls.some(
        ([url]) => url === "/api/auth/sign-in/magic-link",
      ),
    ).toBe(false);
  });

  it("provides a main landmark and a keyboard skip link", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(
      await screen.findByRole("heading", { level: 1, name: /La montagne/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    screen.getByRole("link", { name: "Aller au contenu" }).focus();
    expect(
      screen.getByRole("link", { name: "Aller au contenu" }),
    ).toHaveFocus();
    expect(
      screen.getByRole("link", { name: "Aller au contenu" }),
    ).toHaveAttribute("href", "#main");
    await user.keyboard("{Enter}");
    expect(window.location.hash).toBe("#main");
  });

  it("defaults to the system theme and switches preferences accessibly", async () => {
    const user = userEvent.setup();
    const media = {
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => media),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) =>
        url === "/api/me"
          ? Promise.resolve({
              ok: true,
              status: 200,
              json: async () => ({
                user: {
                  id: "user-1",
                  name: "Mina Manager",
                  email: "mina@example.com",
                },
                trips: [
                  { tripId: "trip-1", tripName: "Ski 2027", role: "manager" },
                ],
              }),
            })
          : Promise.resolve(mockResponse(200)),
      ),
    );
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Bonjour Mina." }),
    ).toBeInTheDocument();
    expect(document.title).toBe("Vos voyages · Traveler");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    await user.click(
      screen.getByRole("button", { name: "Compte de Mina Manager" }),
    );
    const system = screen.getByRole("radio", { name: "Système" });
    const dark = screen.getByRole("radio", { name: "Sombre" });
    const light = screen.getByRole("radio", { name: "Clair" });
    expect(system).toHaveAttribute("aria-checked", "true");
    await user.click(light);
    expect(light).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    await user.click(dark);
    expect(dark).toHaveAttribute("aria-checked", "true");
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    await user.click(system);
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
  });

  it("has no detectable semantic accessibility violations", async () => {
    const { container } = render(<App />);
    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });

  it("provides route navigation for a signed-in member", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        user: {
          id: "user-1",
          name: "Mina Manager",
          email: "manager@example.com",
        },
        trips: [
          {
            tripId: "trip-1",
            tripName: "Ski 2027",
            role: "manager",
            logoVersion: "ski-logo",
          },
          { tripId: "trip-2", tripName: "Randonnée", role: "traveler" },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Bonjour Mina." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mes voyages" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const brandedTrip = screen.getByRole("link", { name: /Ski 2027/ });
    const otherTrip = screen.getByRole("link", { name: /Randonnée/ });
    expect(brandedTrip.querySelector("img")).toHaveAttribute(
      "src",
      "/api/trips/trip-1/logo?v=ski-logo",
    );
    expect(otherTrip.querySelector("img")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Compte de Mina Manager" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Profil et préférences" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("manager@example.com")).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    const results = await axe.run(container, {
      rules: { "color-contrast": { enabled: false } },
    });
    expect(results.violations).toEqual([]);
  });

  it("lets companions update a participant's grouped transport", async () => {
    const user = userEvent.setup();
    const participant = {
      userId: "traveler-1",
      firstName: "Alex",
      lastName: "Voyageur",
      email: "alex@example.com",
      role: "traveler",
      gender: "M",
      genderConfirmed: true,
      dietaryRequirements: null,
      allergens: null,
      profileCompletedAt: null,
      lastLoginAt: null,
      paymentStatus: null,
      amountPaidMinor: null,
      amountDueMinor: null,
      paymentNeedsReview: false,
      emergencyContactFirstName: null,
      emergencyContactLastName: null,
      emergencyContactPhone: null,
      activityProfile: "ski",
      skiDayThree: false,
      transportChoice: "unconfirmed",
      groupId: null,
      carpoolRole: "none",
      carpoolDriverUserId: null,
    };
    const group = {
      id: "group-1",
      tripId: "trip-1",
      name: "Paris Ski",
      sourceCity: "Paris",
      normalizedCity: "paris",
      isDraft: false,
      outboundMeetingAt: null,
      outboundMeetingPlace: null,
      returnMeetingAt: null,
      returnMeetingPlace: null,
      segments: [],
      travelers: [],
    };
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "/api/me")
        return Promise.resolve({
          ok: true,
          status: 200,
          json: async () => ({
            user: {
              id: "staff-1",
              name: "Léa Staff",
              email: "staff@example.com",
            },
            trips: [
              {
                tripId: "trip-1",
                tripName: "Ski 2027",
                role: "companion",
                logoVersion: "organizer-logo",
              },
            ],
          }),
        });
      if (url === "/api/trips/trip-1/travelers")
        return Promise.resolve({
          ok: true,
          json: async () => ({
            travelers: [participant],
          }),
        });
      if (url === "/api/trips/trip-1/ski-day-three/requests")
        return Promise.resolve(Response.json({ deadline: null, requests: [] }));
      if (url === "/api/trips/trip-1/transport")
        return Promise.resolve({
          ok: true,
          json: async () => ({
            groups: [group],
            participants: [],
            drivers: [],
            self: null,
          }),
        });
      return Promise.resolve(mockResponse(200));
    });
    vi.stubGlobal("fetch", fetchMock);
    window.history.pushState({}, "", "/trips/trip-1/organize");
    render(<App />);
    expect(
      await screen.findByText("Participants au total", undefined, {
        timeout: 3_000,
      }),
    ).toBeVisible();
    await user.click(
      await screen.findByRole("tab", { name: "Voyageurs et utilisateurs" }),
    );
    await user.click(
      await screen.findByRole(
        "button",
        { name: /Alex Voyageur/ },
        { timeout: 3_000 },
      ),
    );
    const dialog = await screen.findByRole("dialog");
    expect(document.title).toBe("Espace organisation · Ski 2027 · Traveler");
    expect(
      document.querySelector(
        'img[src="/api/trips/trip-1/logo?v=organizer-logo"]',
      ),
    ).toBeInTheDocument();
    const emailField = within(dialog).getByRole("textbox", {
      name: "Adresse e-mail",
    });
    expect(emailField).toBeDisabled();
    await user.click(
      within(dialog).getByRole("button", { name: /Affectation du transport/ }),
    );
    await user.click(
      await screen.findByRole("option", { name: "Paris Ski · Paris" }),
    );
    await user.click(
      within(dialog).getByRole("button", {
        name: "Enregistrer les modifications",
      }),
    );

    const saveCall = fetchMock.mock.calls.find(
      ([url, options]) =>
        url === "/api/trips/trip-1/participants/traveler-1/admin-profile" &&
        (options as RequestInit | undefined)?.method === "PUT",
    );
    if (!saveCall) throw new Error("Expected the participant update request.");
    expect(
      JSON.parse((saveCall[1] as RequestInit).body as string),
    ).toMatchObject({
      details: { transportChoice: "group", groupId: "group-1" },
    });
  });

  it("requests a sign-in link and does not reveal whether the email is invited", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockImplementation((url: string) =>
        url === "/api/me"
          ? Promise.resolve(mockResponse(401))
          : Promise.resolve(mockResponse(200)),
      );
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await user.type(
      await screen.findByRole("textbox", { name: "Votre adresse e-mail" }),
      "traveler@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: "Recevoir mon lien de connexion" }),
    );

    const signInCall = fetchMock.mock.calls.find(
      ([url]) => url === "/api/auth/sign-in/magic-link",
    );
    if (!signInCall) throw new Error("Expected the magic-link request.");
    expect(signInCall?.[1]).toEqual(
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          email: "traveler@example.com",
          callbackURL: `${window.location.origin}/`,
        }),
      }),
    );
    expect(
      new Headers((signInCall[1] as RequestInit).headers).get("Content-Type"),
    ).toBe("application/json");
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Si cette adresse est autorisée, son lien de connexion est affiché dans le terminal de l’API locale.",
    );
    const retryButton = screen.getByRole("button", {
      name: "Réessayez dans 300 s",
    });
    expect(retryButton).toBeDisabled();
    await user.click(retryButton);
    expect(
      fetchMock.mock.calls.filter(
        ([url]) => url === "/api/auth/sign-in/magic-link",
      ),
    ).toHaveLength(1);
  });

  it("announces an unavailable sign-in service accessibly", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementation((url: string) =>
          url === "/api/me"
            ? Promise.resolve(mockResponse(401))
            : Promise.resolve(mockResponse(503)),
        ),
    );
    render(<App />);

    await user.type(
      await screen.findByRole("textbox", { name: "Votre adresse e-mail" }),
      "traveler@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: "Recevoir mon lien de connexion" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La connexion est momentanément indisponible.",
    );
  });

  it("shows the retry delay when sign-in is rate limited", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) =>
        url === "/api/me"
          ? Promise.resolve(mockResponse(401))
          : Promise.resolve({
              ok: false,
              status: 429,
              headers: new Headers({ "Retry-After": "45" }),
              json: async () => ({}),
            }),
      ),
    );
    render(<App />);

    await user.type(
      await screen.findByRole("textbox", { name: "Votre adresse e-mail" }),
      "traveler@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: "Recevoir mon lien de connexion" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Trop de demandes. Réessayez dans 45 secondes.",
    );
    expect(
      screen.getByRole("button", { name: "Réessayez dans 45 s" }),
    ).toBeDisabled();
  });

  it("re-enables sign-in based on elapsed time when the tab regains focus", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementation((url: string) =>
          Promise.resolve(
            url === "/api/me" ? mockResponse(401) : mockResponse(200),
          ),
        ),
    );
    render(<App />);
    await screen.findByRole("textbox", { name: "Votre adresse e-mail" });

    fireEvent.change(
      screen.getByRole("textbox", { name: "Votre adresse e-mail" }),
      {
        target: { value: "traveler@example.com" },
      },
    );
    fireEvent.submit(
      screen
        .getByRole("button", { name: "Recevoir mon lien de connexion" })
        .closest("form") as HTMLFormElement,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      screen.getByRole("button", { name: "Réessayez dans 300 s" }),
    ).toBeDisabled();

    await act(async () => {
      vi.setSystemTime(Date.now() + 301_000);
      window.dispatchEvent(new Event("focus"));
    });

    expect(
      screen.getByRole("button", { name: "Recevoir mon lien de connexion" }),
    ).toBeEnabled();
  });

  it("shows only the signed-in member's trips and supports signing out", async () => {
    const user = userEvent.setup();
    let isSignedOut = false;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === "/api/auth/sign-out") {
        isSignedOut = true;
        return Promise.resolve(mockResponse(200));
      }
      if (url !== "/api/me") return Promise.resolve(mockResponse(200));
      return isSignedOut
        ? Promise.resolve(mockResponse(401))
        : Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              user: {
                id: "user-1",
                name: "Mina Manager",
                email: "manager@example.com",
              },
              trips: [
                { tripId: "trip-1", tripName: "Ski 2027", role: "manager" },
              ],
            }),
          });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Bonjour Mina." }),
    ).toBeInTheDocument();
    expect(screen.getByText("Gestionnaire")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Compte de Mina Manager" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Se déconnecter" }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/sign-out",
      expect.objectContaining({ method: "POST" }),
    );
    expect(
      await screen.findByRole("heading", {
        name: /La montagne/,
      }),
    ).toBeInTheDocument();
  });

  it("opens a trip workspace with its activity, transport details and private ticket links", async () => {
    const user = userEvent.setup();
    const profile = {
      user: {
        id: "user-1",
        name: "Alex Voyageur",
        email: "traveler@example.com",
      },
      trips: [
        {
          tripId: "trip-1",
          tripName: "Ski 2027",
          role: "traveler" as const,
          logoVersion: "traveler-logo",
        },
      ],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        if (url === "/api/me") {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => profile,
          });
        }
        if (url === "/api/trips/trip-1/traveler") {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              trip: { id: "trip-1", name: "Ski 2027" },
              traveler: {
                firstName: "Alex",
                lastName: "Voyageur",
                gender: "M",
                role: "traveler",
              },
              details: {
                activityProfile: "ski",
                skiDayThree: true,
                transportMode: "train",
                outboundDateTime: "2027-02-15T07:30:00.000Z",
                outboundTimezone: "Europe/Paris",
                outboundLocation: "Paris Gare de Lyon",
                outboundReference: "ABC123",
                outboundSeat: "12A",
                returnDateTime: null,
                returnTimezone: null,
                returnLocation: null,
                returnReference: null,
                returnSeat: null,
                carpoolPreference: null,
                parkingPreference: null,
                updatedAt: null,
              },
              tickets: [
                {
                  id: "ticket-1",
                  kind: "outbound",
                  originalName: "billet-aller.pdf",
                  size: 51200,
                  createdAt: "2026-10-31T10:00:00.000Z",
                },
              ],
            }),
          });
        }
        if (url === "/api/trips/trip-1/transport")
          return Promise.resolve({
            ok: true,
            status: 200,
            json: async () => ({
              groups: [
                {
                  id: "group-1",
                  tripId: "trip-1",
                  name: "Paris Ski",
                  sourceCity: "Paris",
                  normalizedCity: "paris",
                  isDraft: false,
                  outboundMeetingAt: null,
                  outboundMeetingPlace: "Gare de Lyon",
                  returnMeetingAt: null,
                  returnMeetingPlace: null,
                  segments: [
                    {
                      id: "segment-1",
                      direction: "outbound",
                      mode: "train",
                      origin: "Paris",
                      destination: "Moûtiers",
                      departureAt: "2027-02-15T07:30:00.000Z",
                      arrivalAt: null,
                      serviceReference: "ABC123",
                    },
                    {
                      id: "segment-2",
                      direction: "outbound",
                      mode: "bus",
                      origin: "Moûtiers",
                      destination: "Hôtel",
                      departureAt: "2027-02-15T11:00:00",
                      arrivalAt: "2027-02-15T11:45:00",
                      instructions:
                        "Rejoignez le bus devant la sortie de la gare.",
                    },
                    {
                      id: "segment-3",
                      direction: "return",
                      mode: "shuttle",
                      origin: "Hôtel",
                      destination: "Moûtiers",
                      departureAt: "2027-02-17T16:00:00",
                      arrivalAt: null,
                    },
                  ],
                  travelers: [],
                },
              ],
              participants: [],
              drivers: [],
              self: {
                transportChoice: "group",
                groupId: "group-1",
                carpoolRole: "none",
                carpoolDriverUserId: null,
              },
            }),
          });
        if (url === "/api/trips/trip-1/room-requests")
          return Promise.resolve(mockResponse(200, { requests: [] }));
        if (url === "/api/trips/trip-1/rooms")
          return Promise.resolve(mockResponse(200, { rooms: [] }));
        return Promise.resolve(mockResponse(200));
      }),
    );
    render(<App />);

    await user.click(await screen.findByRole("link", { name: /Ski 2027/ }));

    expect(
      await screen.findByRole(
        "heading",
        { name: "Votre séjour" },
        { timeout: 3_000 },
      ),
    ).toBeInTheDocument();
    expect(document.title).toBe("Ski 2027 · Traveler");
    expect(
      document.querySelector(
        'img[src="/api/trips/trip-1/logo?v=traveler-logo"]',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Forfait ski 3 jours")).toBeInTheDocument();
    expect(await screen.findByText("Paris Ski")).toBeInTheDocument();
    expect(
      (await screen.findByText("Train", { selector: "strong" })).closest("li"),
    ).toHaveTextContent(/07:30Paris.*Moûtiers/);
    expect(
      screen.getByText("Bus", { selector: "strong" }).closest("li"),
    ).toHaveTextContent(/11:00Moûtiers.*11:45Hôtel/);
    expect(
      screen.getByText("Navette", { selector: "strong" }).closest("li"),
    ).toHaveTextContent(/Hôtel.*Moûtiers/);
    expect(
      screen.getByText("Rejoignez le bus devant la sortie de la gare."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Gare de Lyon/)).toBeInTheDocument();
    expect(screen.getByText("billet-aller.pdf · 50 Ko")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Télécharger Aller : billet-aller.pdf",
      }),
    ).toHaveAttribute("href", "/api/trips/trip-1/tickets/ticket-1");
    await user.click(screen.getByRole("link", { name: "Tous mes voyages" }));
    await waitFor(() => expect(document.title).toBe("Vos voyages · Traveler"));
  });

  it("revalidates the session on focus and clears the profile after a 401", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          user: {
            id: "user-1",
            name: "Mina Manager",
            email: "manager@example.com",
          },
          trips: [{ tripId: "trip-1", tripName: "Ski 2027", role: "manager" }],
        }),
      })
      .mockResolvedValueOnce(mockResponse(401));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Bonjour Mina." }),
    ).toBeInTheDocument();
    await queryClient.invalidateQueries({
      queryKey: queryKeys.me,
      refetchType: "none",
    });
    focusManager.setFocused(false);
    focusManager.setFocused(true);

    expect(
      await screen.findByRole("heading", {
        name: /La montagne/,
      }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("clears the profile when the session has no trip membership", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          user: {
            id: "user-1",
            name: "Mina Manager",
            email: "manager@example.com",
          },
          trips: [{ tripId: "trip-1", tripName: "Ski 2027", role: "manager" }],
        }),
      })
      .mockResolvedValueOnce(mockResponse(403));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Bonjour Mina." }),
    ).toBeInTheDocument();
    await queryClient.invalidateQueries({
      queryKey: queryKeys.me,
      refetchType: "none",
    });
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    expect(
      await screen.findByRole("heading", {
        name: /La montagne/,
      }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not restore a stale profile response after signing out", async () => {
    const user = userEvent.setup();
    let resolveStaleProfile!: (profile: {
      user: { id: string; name: string; email: string };
      trips: { tripId: string; tripName: string; role: "manager" }[];
    }) => void;
    const staleProfileBody = new Promise<{
      user: { id: string; name: string; email: string };
      trips: { tripId: string; tripName: string; role: "manager" }[];
    }>((resolve) => {
      resolveStaleProfile = resolve;
    });
    const profile = {
      user: {
        id: "user-1",
        name: "Mina Manager",
        email: "manager@example.com",
      },
      trips: [
        { tripId: "trip-1", tripName: "Ski 2027", role: "manager" as const },
      ],
    };
    const staleJson = vi.fn(() => staleProfileBody);
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => profile,
      })
      .mockResolvedValueOnce({ ok: true, status: 200, json: staleJson })
      .mockResolvedValueOnce(mockResponse(200))
      .mockResolvedValueOnce(mockResponse(401));
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Bonjour Mina." }),
    ).toBeInTheDocument();
    await queryClient.invalidateQueries({
      queryKey: queryKeys.me,
      refetchType: "none",
    });
    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(staleJson).toHaveBeenCalledOnce());
    await user.click(
      screen.getByRole("button", { name: "Compte de Mina Manager" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Se déconnecter" }),
    );
    expect(
      await screen.findByRole("heading", {
        name: /La montagne/,
      }),
    ).toBeInTheDocument();

    await act(async () => {
      resolveStaleProfile(profile);
      await staleProfileBody;
    });

    expect(
      screen.getByRole("heading", {
        name: /La montagne/,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Gestionnaire")).not.toBeInTheDocument();
  });
});
