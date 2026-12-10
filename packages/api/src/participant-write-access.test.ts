import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import ExcelJS from "exceljs";
import { expect, it } from "vitest";
import { getTripMembershipRole } from "./datamodel/trip-membership.repository";
import { createManagersStore } from "./managers";
import * as schema from "./schema";
import { commitImportSource } from "./services/imports/commit-import";
import { previewImportSource } from "./services/imports/preview-import";
import {
  appointTripCompanion,
  createTravelerParticipant,
  updateParticipantEmail,
  updateParticipantRole,
} from "./services/participant-management";
import { staffMoveTraveler } from "./services/rooming/room-management-service";
import { setParticipantTransportService } from "./services/transport/transport-service";
import { renameTrip } from "./services/traveler-details";

it("rechecks manager access in write transactions after a separate connection changes the role", async () => {
  const url = "file::memory:?cache=shared";
  const writer = createClient({ url });
  const actorEditor = createClient({ url });
  try {
    const database = drizzle({ client: writer, schema });
    const independent = drizzle({ client: actorEditor, schema });
    await migrate(database, {
      migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
    });
    const tripId = "write-access";
    await database.insert(schema.trips).values([
      { id: tripId, name: "Fixture" },
      { id: "other-trip", name: "Other" },
    ]);
    const manager = await createManagersStore(database).create({
      tripId,
      email: "actor@example.test",
      firstName: "Fixture",
      lastName: "Actor",
    });
    const target = await createManagersStore(database).create({
      tripId,
      email: "target@example.test",
      firstName: "Fixture",
      lastName: "Target",
    });
    await createManagersStore(database).create({
      tripId,
      email: "retained-manager@example.test",
      firstName: "Retained",
      lastName: "Manager",
    });
    const identity = {
      email: "new@example.test",
      firstName: "New",
      lastName: "Member",
    };
    const actorId = manager.userId;
    expect(await getTripMembershipRole(database, tripId, actorId)).toEqual({
      role: "manager",
    });
    expect(
      await updateParticipantRole(
        database,
        "other-trip",
        target.userId,
        "companion",
        actorId,
      ),
    ).toBe("not_found");
    expect(
      await renameTrip(
        database,
        tripId,
        "Before revocation",
        undefined,
        actorId,
      ),
    ).toMatchObject({ ok: true });
    const xlsx = new ExcelJS.Workbook();
    const sheet = xlsx.addWorksheet("Fixture");
    sheet.addRow([
      "Nom",
      "Prénom",
      "Email",
      "Référence",
      "Référence produit",
      "Statut de la commande",
      "Montant déjà réglé",
      "Restant dû sur la commande",
    ]);
    sheet.addRow([
      "Recette",
      "Voyageur",
      "roster@example.test",
      "test-001",
      "TEST SKI",
      "Validée",
      100,
      0,
    ]);
    const bytes = Uint8Array.from(
      new Uint8Array(await xlsx.xlsx.writeBuffer()),
    ).buffer;
    const preview = await previewImportSource(
      database,
      tripId,
      actorId,
      "validated_roster",
      bytes,
    );
    expect(preview).toMatchObject({ previewId: expect.any(String) });
    if (!("previewId" in preview) || !preview.previewId)
      throw new Error("Missing test preview");
    const options = {
      managerEmails: [],
      accountMappings: {},
      transportMappings: {},
      excludedRows: [],
    };
    await independent
      .update(schema.tripMemberships)
      .set({ role: "traveler" })
      .where(
        and(
          eq(schema.tripMemberships.tripId, tripId),
          eq(schema.tripMemberships.userId, actorId),
        ),
      );
    expect(
      await updateParticipantRole(
        database,
        tripId,
        target.userId,
        "companion",
        actorId,
      ),
    ).toBe("forbidden");
    expect(
      await updateParticipantEmail(
        database,
        tripId,
        target.userId,
        identity.email,
        actorId,
      ),
    ).toEqual({ status: "forbidden" });
    expect(
      await createTravelerParticipant(database, tripId, identity, actorId),
    ).toEqual({ error: "forbidden" });
    expect(
      await appointTripCompanion(database, tripId, identity, actorId),
    ).toEqual({ error: "forbidden" });
    expect(
      await renameTrip(
        database,
        tripId,
        "After revocation",
        undefined,
        actorId,
      ),
    ).toEqual({ ok: false, error: "forbidden" });
    expect(
      await staffMoveTraveler(
        database,
        tripId,
        target.userId,
        null,
        "dummy-room",
        actorId,
      ),
    ).toEqual({ error: "forbidden" });
    expect(
      await setParticipantTransportService(
        database,
        tripId,
        target.userId,
        actorId,
        { choice: "none" },
      ),
    ).toEqual({ error: "forbidden" });
    expect(
      await getTripMembershipRole(database, tripId, target.userId),
    ).toEqual({ role: "manager" });
    expect(
      await database
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, identity.email)),
    ).toEqual([]);
    expect(
      await database
        .select({ name: schema.trips.name })
        .from(schema.trips)
        .where(eq(schema.trips.id, tripId)),
    ).toEqual([{ name: "Before revocation" }]);
    await expect(
      previewImportSource(database, tripId, actorId, "validated_roster", bytes),
    ).resolves.toEqual({ error: "forbidden" });
    await expect(
      commitImportSource(
        database,
        tripId,
        actorId,
        "validated_roster",
        preview.previewId,
        bytes,
        options,
      ),
    ).rejects.toMatchObject({ code: "forbidden" });
    expect(await database.select().from(schema.tripRegistrations)).toEqual([]);
    expect(
      await database
        .select({ id: schema.tripImportPreviews.id })
        .from(schema.tripImportPreviews),
    ).toEqual([{ id: preview.previewId }]);
    writer.close();
    await expect(
      updateParticipantEmail(
        database,
        tripId,
        target.userId,
        identity.email,
        actorId,
      ),
    ).rejects.toThrow();
  } finally {
    writer.close();
    actorEditor.close();
  }
});
