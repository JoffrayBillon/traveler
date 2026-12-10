import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import sharp from "sharp";
import { afterEach, expect, it, vi } from "vitest";
import { createApp } from "./app";
import { createAuth, createMagicLinkCapture } from "./auth";
import { createManagersStore } from "./managers";
import * as schema from "./schema";
import { purgeExpiredTrips } from "./services/purge-expired-trips";

const origin = "http://127.0.0.1:5173";
const environment = {
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: "local-test-secret-for-trip-logo-tests",
};
const clients: ReturnType<typeof createClient>[] = [];
const png = new Uint8Array(
  await sharp({
    create: { width: 3, height: 2, channels: 3, background: "#225544" },
  })
    .png()
    .toBuffer(),
);

afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(clients.splice(0).map((client) => client.close()));
});

async function createFixture() {
  const client = createClient({ url: "file::memory:" });
  clients.push(client);
  const database = drizzle({ client, schema });
  await migrate(database, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
  await database.insert(schema.trips).values([
    { id: "trip-one", name: "Trip one" },
    { id: "trip-two", name: "Trip two" },
  ]);
  const manager = await createManagersStore(database).create({
    tripId: "trip-one",
    email: "manager@example.test",
    firstName: "Morgan",
    lastName: "Manager",
  });
  await database.insert(schema.users).values({
    id: "traveler",
    name: "Taylor Traveler",
    email: "traveler@example.test",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  await database.insert(schema.tripMemberships).values({
    id: "traveler-membership",
    tripId: "trip-one",
    userId: "traveler",
    role: "traveler",
    firstName: "Taylor",
    lastName: "Traveler",
  });

  const links = new Map<string, string>();
  const backgroundTasks: Promise<unknown>[] = [];
  const services = {
    client,
    database,
    auth: createAuth(database, environment, async (email, url) => {
      links.set(email, url);
    }),
    scheduleBackgroundTask: (task: Promise<unknown>) => {
      backgroundTasks.push(task);
    },
    magicLinkCapture: createMagicLinkCapture(),
  };
  const files = new Map<string, Uint8Array>();
  const storage = {
    put: vi.fn(async (path: string, file: File) => {
      files.set(path, new Uint8Array(await file.arrayBuffer()));
    }),
    get: vi.fn(async (path: string) => {
      const bytes = files.get(path);
      if (!bytes) return null;
      const content = new Uint8Array(bytes.byteLength);
      content.set(bytes);
      return { statusCode: 200, stream: new Blob([content.buffer]).stream() };
    }),
    del: vi.fn(async (path: string) => {
      files.delete(path);
    }),
  };
  const app = createApp(
    () => client,
    () => services,
    {
      authEnvironment: environment,
      ticketStorage: storage,
      ticketStorageAvailable: () => true,
    },
  );

  async function signIn(email: string) {
    await app.request("/api/auth/sign-in/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ email, callbackURL: "/" }),
    });
    await Promise.all(backgroundTasks.splice(0));
    const link = links.get(email);
    if (!link) throw new Error("Missing sign-in link");
    const response = await app.request(link, {
      method: "POST",
      headers: { Origin: origin },
      body: new URL(link).searchParams,
    });
    const cookie = response.headers.get("set-cookie")?.split(";")[0];
    if (!cookie) throw new Error("Missing test session");
    return cookie;
  }

  return {
    app,
    database,
    files,
    manager,
    signIn,
    storage,
  };
}

function upload(
  app: Awaited<ReturnType<typeof createFixture>>["app"],
  cookie: string,
  bytes = png,
  type = "image/png",
) {
  const form = new FormData();
  form.set("file", new File([bytes], "logo.png", { type }));
  return app.request("/api/trips/trip-one/logo", {
    method: "PUT",
    headers: { Cookie: cookie },
    body: form,
  });
}

it("lets a manager upload, read and replace a private trip logo for trip members", async () => {
  const { app, database, manager, signIn, storage } = await createFixture();
  vi.stubEnv("VERCEL_ENV", "development");
  const managerCookie = await signIn(manager.email);
  const travelerCookie = await signIn("traveler@example.test");
  const withoutLogo = await app.request("/api/me", {
    headers: { Cookie: managerCookie },
  });
  expect((await withoutLogo.json()).trips[0]).not.toHaveProperty("logoVersion");

  const firstUpload = await upload(app, managerCookie, png, "text/plain");
  expect(firstUpload.status).toBe(200);
  const firstVersion = (await firstUpload.json()).logoVersion as string;
  expect(firstVersion).toBeTruthy();
  const firstPath = storage.put.mock.calls[0]?.[0];
  if (!firstPath) throw new Error("Expected the original storage path");
  expect(firstPath).toContain(`/trips/trip-one/logos/${firstVersion}`);
  const me = await app.request("/api/me", {
    headers: { Cookie: managerCookie },
  });
  const identity = (await me.json()) as { trips: Record<string, unknown>[] };
  expect(identity).toMatchObject({
    trips: [{ tripId: "trip-one", logoVersion: firstVersion }],
  });
  expect(identity.trips[0]).not.toHaveProperty("logoBlobPath");
  expect(identity.trips[0]).not.toHaveProperty("logoContentType");
  expect(
    await database
      .select({ logoVersion: schema.trips.logoVersion })
      .from(schema.trips)
      .where(eq(schema.trips.id, "trip-one")),
  ).toEqual([{ logoVersion: firstVersion }]);

  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feature-branch");
  const response = await app.request(
    `/api/trips/trip-one/logo?v=${firstVersion}`,
    { headers: { Cookie: travelerCookie } },
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/webp");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(await sharp(await response.arrayBuffer()).metadata()).toMatchObject({
    format: "webp",
    width: 3,
    height: 2,
  });
  expect(storage.get).toHaveBeenCalledWith(firstPath, { access: "private" });
  storage.del.mockRejectedValueOnce(new Error("Temporary Blob failure"));
  const secondUpload = await upload(app, managerCookie);
  expect(secondUpload.status).toBe(200);
  const secondVersion = (await secondUpload.json()).logoVersion as string;
  expect(secondVersion).not.toBe(firstVersion);
  expect(storage.del).toHaveBeenCalledWith(firstPath);
  expect(
    await database.select().from(schema.pendingTicketBlobDeletions),
  ).toContainEqual({
    blobPath: expect.stringContaining(`/logos/${firstVersion}`),
    availableAt: 0,
    queuedAt: expect.any(Number),
  });
  expect(await purgeExpiredTrips(database, storage, new Date())).toMatchObject({
    deleted: 1,
    failed: 0,
  });
  const stale = await app.request(
    `/api/trips/trip-one/logo?v=${firstVersion}`,
    { headers: { Cookie: travelerCookie } },
  );
  expect(stale.status).toBe(404);
});

it("restricts logo changes to managers and validates actual image bytes", async () => {
  const { app, manager, signIn, storage } = await createFixture();
  const managerCookie = await signIn(manager.email);
  const travelerCookie = await signIn("traveler@example.test");

  expect((await upload(app, travelerCookie)).status).toBe(403);
  const mislabeled = await upload(
    app,
    managerCookie,
    png.slice(0, 8),
    "image/png",
  );
  expect(mislabeled.status).toBe(400);
  expect(await mislabeled.json()).toMatchObject({ error: "invalid_trip_logo" });
  const svg = await upload(
    app,
    managerCookie,
    new TextEncoder().encode("<svg></svg>"),
    "image/svg+xml",
  );
  expect(svg.status).toBe(400);
  expect(await svg.json()).toMatchObject({ error: "invalid_trip_logo" });
  expect(storage.put).not.toHaveBeenCalled();

  const tooLarge = await upload(
    app,
    managerCookie,
    new Uint8Array(2 * 1024 * 1024 + 1),
  );
  expect(tooLarge.status).toBe(413);
  expect(await tooLarge.json()).toMatchObject({
    error: "trip_logo_too_large",
  });

  const overRequestLimit = await upload(
    app,
    managerCookie,
    new Uint8Array(3 * 1024 * 1024),
  );
  expect(overRequestLimit.status).toBe(413);
  expect(await overRequestLimit.json()).toMatchObject({
    error: "trip_logo_too_large",
  });
});

it("lets a manager remove a logo and does not expose another trip's logo", async () => {
  const { app, database, files, manager, signIn, storage } =
    await createFixture();
  vi.stubEnv("VERCEL_ENV", "development");
  const cookie = await signIn(manager.email);
  const travelerCookie = await signIn("traveler@example.test");
  const headers = { Cookie: cookie };
  expect((await upload(app, cookie)).status).toBe(200);
  const logoPath = storage.put.mock.calls[0]?.[0];
  const otherLogoPath = "development/trips/trip-two/logos/test-logo";
  files.set(otherLogoPath, png);
  await database
    .update(schema.trips)
    .set({
      logoBlobPath: otherLogoPath,
      logoContentType: "image/png",
      logoVersion: "test-logo",
    })
    .where(eq(schema.trips.id, "trip-two"));
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("VERCEL_GIT_COMMIT_REF", "feature-branch");

  const forbidden = await app.request("/api/trips/trip-one/logo", {
    method: "DELETE",
    headers: { Cookie: travelerCookie },
  });
  expect(forbidden.status).toBe(403);

  const response = await app.request("/api/trips/trip-one/logo", {
    method: "DELETE",
    headers,
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ logoVersion: null });
  expect(storage.del).toHaveBeenCalledWith(logoPath);
  const otherTrip = await app.request("/api/trips/trip-two/logo", {
    headers,
  });
  expect(storage.get).not.toHaveBeenCalled();
  const removed = await app.request("/api/trips/trip-one/logo", { headers });
  expect(otherTrip.status).toBe(404);
  expect(removed.status).toBe(404);
});
