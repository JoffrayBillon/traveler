import { expect, it } from "vitest";
import { isSkiDayThreeRequestOpen } from "./services/trips/ski-day-three";

it("keeps the selected date open until midnight in Europe/Paris", () => {
  const before = new Date("2027-01-30T22:59:59Z");
  const after = new Date("2027-01-30T23:00:00Z");
  expect(isSkiDayThreeRequestOpen(null, before)).toBe(false);
  expect(isSkiDayThreeRequestOpen("2027-01-30", before)).toBe(true);
  expect(isSkiDayThreeRequestOpen("2027-01-30", after)).toBe(false);
});

import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { createApp } from "./app";
import { createAuth } from "./auth";
import { createManagersStore } from "./managers";
import * as schema from "./schema";
import { createTripsStore } from "./trips";

it("keeps a ski request pending until staff approve it and rejects unauthorized or ineligible requests", async () => {
  const client = createClient({ url: "file::memory:" });
  try {
    const database = drizzle({ client, schema });
    await migrate(database, {
      migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
    });
    const trip = await createTripsStore(database).create("Winter trip");
    const other = await createTripsStore(database).create("Other trip");
    const origin = "http://127.0.0.1:5173";
    const links = new Map<string, string>();
    const background: Promise<unknown>[] = [];
    const auth = createAuth(
      database,
      {
        BETTER_AUTH_URL: origin,
        BETTER_AUTH_SECRET: "ski-day-three-tests-local-secret",
      },
      async (email, link) => {
        links.set(email, link);
      },
    );
    const app = createApp(
      () => client,
      () => ({
        database,
        auth,
        scheduleBackgroundTask: (task) => {
          background.push(task);
        },
      }),
    );

    async function signIn(
      name: string,
      role: "traveler" | "manager",
      activity?: "ski" | "spa",
    ) {
      const email = `${name.toLowerCase()}@example.test`;
      const member = await createManagersStore(database).create({
        tripId: trip.id,
        firstName: name,
        lastName: "Example",
        email,
      });
      await database
        .update(schema.tripMemberships)
        .set({ role })
        .where(eq(schema.tripMemberships.userId, member.userId));
      if (activity)
        await database.insert(schema.travelerDetails).values({
          tripId: trip.id,
          userId: member.userId,
          activityProfile: activity,
        });
      await app.request("/api/auth/sign-in/magic-link", {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ email, callbackURL: "/" }),
      });
      await Promise.all(background.splice(0));
      const link = links.get(email);
      if (!link) throw new Error("Missing test sign-in link");
      const login = await app.request(link, {
        method: "POST",
        headers: { Origin: origin },
        body: new URL(link).searchParams,
      });
      const cookie = login.headers.get("set-cookie")?.split(";")[0];
      if (!cookie) throw new Error("Missing test session");
      return {
        userId: member.userId,
        headers: { Cookie: cookie, "Content-Type": "application/json" },
      };
    }

    const manager = await signIn("Mina", "manager");
    const skier = await signIn("Alex", "traveler", "ski");
    const spaGuest = await signIn("Robin", "traveler", "spa");
    const manualGuest = await signIn("Sam", "traveler", "ski");
    const base = `/api/trips/${trip.id}/ski-day-three`;
    const request = (member: typeof skier) =>
      app.request(base, {
        method: "POST",
        headers: member.headers,
        body: "{}",
      });
    const setDeadline = (member: typeof skier, deadline: string | null) =>
      app.request(`${base}/deadline`, {
        method: "PUT",
        headers: {
          ...member.headers,
          "Content-Type": "Application/JSON; charset=utf-8",
        },
        body: JSON.stringify({ deadline }),
      });
    const decisionPath = `${base}/requests/${skier.userId}`;
    const approve = (member: typeof skier) =>
      app.request(decisionPath, {
        method: "PATCH",
        headers: member.headers,
        body: '{"approve":true}',
      });

    expect((await app.request(base)).status).toBe(401);
    expect(
      (
        await app.request(`/api/trips/${other.id}/ski-day-three`, {
          headers: skier.headers,
        })
      ).status,
    ).toBe(404);
    expect((await request(skier)).status).toBe(409);
    expect((await setDeadline(skier, "2099-01-30")).status).toBe(403);
    expect((await setDeadline(manager, "2099-02-31")).status).toBe(400);
    expect((await setDeadline(manager, "2099-01-30")).status).toBe(200);
    expect((await request(spaGuest)).status).toBe(409);
    expect(await (await request(manualGuest)).json()).toEqual({
      status: "pending",
    });
    const activityPath = `/api/trips/${trip.id}/participants/${manualGuest.userId}/activity`;
    const updateActivity = (
      skiDayThree: boolean,
      previousSkiDayThree?: boolean,
    ) =>
      app.request(activityPath, {
        method: "PATCH",
        headers: manager.headers,
        body: JSON.stringify({
          activityProfile: "ski",
          skiDayThree,
          previousSkiDayThree,
        }),
      });
    expect((await updateActivity(true, false)).status).toBe(200);
    expect(
      await (await app.request(base, { headers: manualGuest.headers })).json(),
    ).toMatchObject({ status: null, included: true });
    expect((await updateActivity(false)).status).toBe(409);
    expect((await updateActivity(false, true)).status).toBe(200);
    expect(await (await request(skier)).json()).toEqual({ status: "pending" });
    expect(await (await request(skier)).json()).toEqual({ status: "pending" });
    expect(
      (await app.request(`${base}/requests`, { headers: skier.headers }))
        .status,
    ).toBe(403);
    expect(
      await (
        await app.request(`${base}/requests`, { headers: manager.headers })
      ).json(),
    ).toMatchObject({ requests: [{ userId: skier.userId }] });
    expect((await approve(skier)).status).toBe(403);
    await database
      .update(schema.travelerDetails)
      .set({ activityProfile: "ski" })
      .where(eq(schema.travelerDetails.userId, spaGuest.userId));
    expect(await (await request(spaGuest)).json()).toEqual({
      status: "pending",
    });
    const reject = await app.request(`${base}/requests/${spaGuest.userId}`, {
      method: "PATCH",
      headers: manager.headers,
      body: '{"approve":false}',
    });
    expect(await reject.json()).toEqual({ status: "rejected" });
    expect(
      await (await app.request(base, { headers: spaGuest.headers })).json(),
    ).toMatchObject({ status: "rejected" });
    expect((await request(spaGuest)).status).toBe(409);
    expect((await setDeadline(manager, "2000-01-30")).status).toBe(200);
    expect(await (await approve(manager)).json()).toEqual({
      status: "approved",
    });
    const staleProfile = await app.request(
      `/api/trips/${trip.id}/participants/${skier.userId}/admin-profile`,
      {
        method: "PUT",
        headers: manager.headers,
        body: JSON.stringify({
          profile: {
            firstName: "Alex",
            lastName: "Example",
            gender: null,
            dietaryRequirements: "Vegan",
          },
          details: {
            activityProfile: "ski",
            skiDayThree: false,
            previousSkiDayThree: false,
            transportChoice: "unconfirmed",
            groupId: null,
            carpoolRole: "none",
            carpoolDriverUserId: null,
          },
          email: "alex@example.test",
          role: "traveler",
        }),
      },
    );
    expect(await staleProfile.json()).toEqual({ status: "saved" });
    expect(
      await (
        await app.request(`/api/trips/${trip.id}/traveler`, {
          headers: skier.headers,
        })
      ).json(),
    ).toMatchObject({ details: { skiDayThree: true } });
    expect((await approve(manager)).status).toBe(404);
  } finally {
    client.close();
  }
});
