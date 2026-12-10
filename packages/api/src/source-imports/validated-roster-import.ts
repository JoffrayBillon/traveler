import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import { normalizeEmail } from "../email";
import * as schema from "../schema";
import type { ValidatedRosterRow } from "../source-import/types";
import { applyRegistrationTransport } from "./apply-registration-transport";
import { batchRows } from "./batch-rows";
import { cancelMissingValidatedRegistrations } from "./cancel-missing-validated-registrations";
import type { DatabaseTransaction } from "./database.types";
import { DuplicateNormalizedEmailError } from "./errors";
import { planValidatedRosterRow } from "./validated-roster-fields";

export async function importValidatedRoster(
  database: AppDatabase,
  tripId: string,
  rows: ValidatedRosterRow[],
  existingTransaction?: DatabaseTransaction,
  actorUserId?: string,
) {
  const now = new Date();
  const run = async (transaction: DatabaseTransaction) => {
    const existingRows = await transaction
      .select()
      .from(schema.tripRegistrations)
      .where(eq(schema.tripRegistrations.tripId, tripId));
    const registrationByReference = new Map(
      existingRows.map((row) => [row.reference, row]),
    );
    const incomingReferences = new Set(rows.map((row) => row.reference));
    const previousActiveRows = existingRows.filter(
      (row) => row.status === "validated",
    );

    const usersByEmail = new Map<string, string>();
    const emailCandidates = [
      ...new Set(
        rows
          .filter((row) => !registrationByReference.get(row.reference)?.userId)
          .map((row) => normalizeEmail(row.email)),
      ),
    ];
    if (emailCandidates.length) {
      const users = await transaction
        .select({ id: schema.users.id, email: schema.users.email })
        .from(schema.users)
        .where(
          inArray(sql<string>`lower(${schema.users.email})`, emailCandidates),
        );
      for (const user of users) {
        const email = normalizeEmail(user.email);
        if (usersByEmail.has(email)) throw new DuplicateNormalizedEmailError();
        usersByEmail.set(email, user.id);
      }
    }

    const usersToInsert: (typeof schema.users.$inferInsert)[] = [];
    const registrations: (typeof schema.tripRegistrations.$inferInsert)[] = [];
    const memberships = new Map<
      string,
      typeof schema.tripMemberships.$inferInsert
    >();
    const details = new Map<
      string,
      typeof schema.travelerDetails.$inferInsert
    >();
    const activeUserIds = new Set<string>();
    let created = 0;
    let updated = 0;

    for (const row of rows) {
      const current = registrationByReference.get(row.reference);
      const plan = planValidatedRosterRow(row, current);
      const { sourceEmail, firstName, lastName, gender, activityProfile } =
        plan.values;
      let userId = current?.userId ?? usersByEmail.get(sourceEmail);
      if (!userId) {
        userId = randomUUID();
        usersByEmail.set(sourceEmail, userId);
        usersToInsert.push({
          id: userId,
          name: `${firstName} ${lastName}`,
          email: sourceEmail,
          emailVerified: false,
          createdAt: now,
          updatedAt: now,
        });
      }
      activeUserIds.add(userId);
      if (plan.action === "added") created++;
      if (plan.action === "updated") updated++;
      if (plan.action === "unchanged") continue;
      registrations.push({
        ...current,
        ...plan.values,
        id: current?.id ?? randomUUID(),
        tripId,
        reference: row.reference,
        userId,
        lastImportedAt: current?.lastImportedAt ?? now,
        createdAt: current?.createdAt ?? now,
        updatedAt: now,
      });

      if (
        (!current?.userId || current.status !== "validated") &&
        !memberships.has(userId)
      ) {
        memberships.set(userId, {
          id: randomUUID(),
          tripId,
          userId,
          role: "traveler",
          firstName,
          lastName,
          gender,
        });
        details.set(userId, {
          tripId,
          userId,
          activityProfile,
          skiDayThree:
            activityProfile === "ski" && (current?.skiDayThree ?? false),
          transportMode: current?.transportMode ?? null,
          departureCity: current?.departureCity ?? null,
          updatedAt: now,
        });
      }
    }

    for (const batch of batchRows(usersToInsert))
      await transaction.insert(schema.users).values(batch);
    for (const batch of batchRows(registrations))
      await transaction
        .insert(schema.tripRegistrations)
        .values(batch)
        .onConflictDoUpdate({
          target: [
            schema.tripRegistrations.tripId,
            schema.tripRegistrations.reference,
          ],
          set: {
            userId: sql`excluded.user_id`,
            status: sql`excluded.status`,
            sourceEmail: sql`excluded.source_email`,
            firstName: sql`excluded.first_name`,
            lastName: sql`excluded.last_name`,
            gender: sql`excluded.gender`,
            activityProfile: sql`excluded.activity_profile`,
            paymentStatus: sql`excluded.payment_status`,
            amountPaidMinor: sql`excluded.amount_paid_minor`,
            amountDueMinor: sql`excluded.amount_due_minor`,
            lastImportedAt: sql`excluded.last_imported_at`,
            updatedAt: sql`excluded.updated_at`,
          },
        });
    for (const batch of batchRows([...memberships.values()]))
      await transaction
        .insert(schema.tripMemberships)
        .values(batch)
        .onConflictDoNothing({
          target: [
            schema.tripMemberships.tripId,
            schema.tripMemberships.userId,
          ],
        });
    for (const batch of batchRows([...details.values()]))
      await transaction
        .insert(schema.travelerDetails)
        .values(batch)
        .onConflictDoNothing({
          target: [
            schema.travelerDetails.tripId,
            schema.travelerDetails.userId,
          ],
        });

    const cancelled = await cancelMissingValidatedRegistrations(
      transaction,
      tripId,
      previousActiveRows,
      incomingReferences,
      activeUserIds,
      now,
      actorUserId,
    );
    if (memberships.size || cancelled)
      await applyRegistrationTransport(
        transaction,
        tripId,
        [...memberships.keys()],
        actorUserId,
      );
    return { created, updated, cancelled };
  };
  return existingTransaction
    ? run(existingTransaction)
    : database.transaction(run);
}
