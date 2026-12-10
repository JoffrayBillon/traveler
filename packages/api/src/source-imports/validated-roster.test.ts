import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, it } from "vitest";
import * as schema from "../schema";
import type { ValidatedRosterRow } from "../source-import/types";
import { createTripsStore } from "../trips";
import { previewValidatedRoster } from "./validated-roster";
import { importValidatedRoster } from "./validated-roster-import";

it("keeps an existing enrollment and organizer edits while previewing and updating payment", async () => {
  const client = createClient({ url: "file::memory:" });
  try {
    const database = drizzle({ client, schema });
    await migrate(database, {
      migrationsFolder: fileURLToPath(
        new URL("../../drizzle", import.meta.url),
      ),
    });
    const trip = await createTripsStore(database).create("Roster test");
    const row: ValidatedRosterRow = {
      row: 2,
      reference: "book-1",
      firstName: "Alex",
      lastName: "Example",
      email: "alex@example.test",
      gender: "F",
      activityProfile: "spa",
      paymentStatus: "partially_paid",
      amountPaidMinor: 400,
      amountDueMinor: 600,
    };
    const withoutGender = { ...row, gender: null };
    const membership = () =>
      database
        .select()
        .from(schema.tripMemberships)
        .where(eq(schema.tripMemberships.tripId, trip.id));
    const registration = () =>
      database
        .select()
        .from(schema.tripRegistrations)
        .where(eq(schema.tripRegistrations.tripId, trip.id));

    await importValidatedRoster(database, trip.id, [row]);
    await database
      .update(schema.travelerDetails)
      .set({
        activityProfile: "ski",
        skiDayThree: true,
        transportChoice: "unconfirmed",
      })
      .where(eq(schema.travelerDetails.tripId, trip.id));
    await database
      .update(schema.tripRegistrations)
      .set({ transportMode: "none" })
      .where(eq(schema.tripRegistrations.tripId, trip.id));
    const preview = await previewValidatedRoster(database, trip.id, [
      withoutGender,
    ]);
    expect(preview.changes).toMatchObject([
      {
        action: "unchanged",
        values: [],
        preservedActivityProfile: { current: "ski", file: "spa" },
      },
    ]);
    await importValidatedRoster(database, trip.id, [withoutGender]);
    expect(await registration()).toMatchObject([{ gender: "F" }]);
    expect(await membership()).toMatchObject([
      { gender: "F", genderConfirmed: false },
    ]);

    const withCorrection = {
      ...row,
      firstName: "Ancien prénom",
      email: "old@example.test",
      gender: "M" as const,
      paymentStatus: "paid" as const,
      amountPaidMinor: 1000,
      amountDueMinor: 0,
    };
    const correctionPreview = await previewValidatedRoster(database, trip.id, [
      withCorrection,
    ]);
    expect(correctionPreview.changes).toMatchObject([
      {
        action: "updated",
        firstName: "Alex",
        preservedActivityProfile: { current: "ski", file: "spa" },
        values: [
          { field: "paymentStatus", before: "partially_paid", after: "paid" },
          { field: "amountPaidMinor", before: 400, after: 1000 },
          { field: "amountDueMinor", before: 600, after: 0 },
        ],
      },
    ]);
    expect(
      await importValidatedRoster(database, trip.id, [withCorrection]),
    ).toEqual({
      created: 0,
      updated: 1,
      cancelled: 0,
    });
    expect(
      await importValidatedRoster(database, trip.id, [withCorrection]),
    ).toEqual({
      created: 0,
      updated: 0,
      cancelled: 0,
    });
    expect(await registration()).toMatchObject([
      {
        gender: "F",
        firstName: "Alex",
        sourceEmail: "alex@example.test",
        activityProfile: "spa",
        paymentStatus: "paid",
        amountDueMinor: 0,
      },
    ]);
    expect(await membership()).toMatchObject([
      { gender: "F", genderConfirmed: false, firstName: "Alex" },
    ]);
    expect(await database.select().from(schema.travelerDetails)).toMatchObject([
      {
        activityProfile: "ski",
        skiDayThree: true,
        transportChoice: "unconfirmed",
      },
    ]);

    expect(
      (await previewValidatedRoster(database, trip.id, [])).changes,
    ).toMatchObject([
      {
        action: "removed",
        values: [{ field: "status", before: "validated", after: "cancelled" }],
      },
    ]);
    await importValidatedRoster(database, trip.id, []);
    expect(await membership()).toEqual([]);
    await importValidatedRoster(database, trip.id, [withoutGender]);
    expect(await membership()).toMatchObject([
      { gender: "F", genderConfirmed: false },
    ]);

    await database
      .update(schema.tripMemberships)
      .set({ genderConfirmed: true })
      .where(eq(schema.tripMemberships.tripId, trip.id));
    await importValidatedRoster(database, trip.id, [withoutGender]);
    await importValidatedRoster(database, trip.id, [row]);
    expect(await membership()).toMatchObject([
      { gender: "F", genderConfirmed: true },
    ]);

    await database
      .update(schema.travelerDetails)
      .set({ activityProfile: "ski", transportChoice: "unconfirmed" })
      .where(eq(schema.travelerDetails.tripId, trip.id));
    const newReference = { ...row, reference: "book-2" };
    expect(
      (await previewValidatedRoster(database, trip.id, [row, newReference]))
        .changes,
    ).toMatchObject([
      {},
      {
        action: "added",
        preservedActivityProfile: { current: "ski", file: "spa" },
      },
    ]);

    await database.insert(schema.transportGroups).values([
      {
        id: "group-paris",
        tripId: trip.id,
        name: "Paris",
        sourceCity: "Paris",
        normalizedCity: "paris",
      },
      {
        id: "group-nantes",
        tripId: trip.id,
        name: "Nantes",
        sourceCity: "Nantes",
        normalizedCity: "nantes",
      },
    ]);
    await database
      .update(schema.tripRegistrations)
      .set({ transportMode: "train", importedTransportGroupId: "group-paris" })
      .where(eq(schema.tripRegistrations.tripId, trip.id));
    const [existing] = await registration();
    if (!existing) throw new Error("Missing first registration");
    await database.insert(schema.tripRegistrations).values({
      ...existing,
      id: "detailed-book-2",
      reference: newReference.reference,
      userId: null,
      importedTransportGroupId: "group-nantes",
      lastImportedAt: null,
    });
    await importValidatedRoster(database, trip.id, [row, newReference]);
    expect(
      await database.select().from(schema.transportGroupAssignments),
    ).toEqual([]);
    await importValidatedRoster(database, trip.id, [row]);
    expect(
      await database.select().from(schema.transportGroupAssignments),
    ).toMatchObject([{ groupId: "group-paris", userId: existing.userId }]);
  } finally {
    client.close();
  }
});
