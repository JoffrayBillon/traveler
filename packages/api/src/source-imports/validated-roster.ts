import { eq } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import * as schema from "../schema";
import type { ValidatedRosterRow } from "../source-import/types";
import { compareRegistrationFields } from "./registration-preview";
import {
  planValidatedRosterRow,
  resolveValidatedRosterAccounts,
} from "./validated-roster-fields";

export async function previewValidatedRoster(
  database: AppDatabase,
  tripId: string,
  rows: ValidatedRosterRow[],
) {
  const existing = await database
    .select()
    .from(schema.tripRegistrations)
    .where(eq(schema.tripRegistrations.tripId, tripId));
  const byReference = new Map(existing.map((row) => [row.reference, row]));
  const usersByEmail = await resolveValidatedRosterAccounts(
    database,
    rows,
    byReference,
  );
  const details = await database
    .select({
      userId: schema.travelerDetails.userId,
      activityProfile: schema.travelerDetails.activityProfile,
    })
    .from(schema.travelerDetails)
    .where(eq(schema.travelerDetails.tripId, tripId));
  const detailByUser = new Map(
    details.map((detail) => [detail.userId, detail]),
  );
  const incoming = new Set(rows.map((row) => row.reference));
  const changes = rows.map((row) => {
    const current = byReference.get(row.reference);
    const plan = planValidatedRosterRow(row, current);
    const userId = current?.userId ?? usersByEmail.get(plan.values.sourceEmail);
    const detail = userId ? detailByUser.get(userId) : undefined;
    const activityProfile = detail
      ? detail.activityProfile
      : plan.values.activityProfile;
    return {
      row: row.row,
      reference: row.reference,
      firstName: plan.values.firstName,
      lastName: plan.values.lastName,
      action: plan.action,
      values: plan.changes,
      ...(activityProfile !== row.activityProfile
        ? {
            preservedActivityProfile: {
              current: activityProfile,
              file: row.activityProfile,
            },
          }
        : {}),
    };
  });
  const removed = existing.filter(
    (row) => row.status === "validated" && !incoming.has(row.reference),
  );
  return {
    added: changes.filter((row) => row.action === "added").length,
    updated: changes.filter((row) => row.action === "updated").length,
    unchanged: changes.filter((row) => row.action === "unchanged").length,
    removed: removed.length,
    missingDetail: rows.filter(
      (row) => !byReference.get(row.reference)?.transportMode,
    ).length,
    changes: [
      ...changes,
      ...removed.map((row) => ({
        row: null,
        reference: row.reference,
        firstName: row.firstName,
        lastName: row.lastName,
        action: "removed",
        values: compareRegistrationFields(["status"], row, {
          status: "cancelled",
        }),
      })),
    ],
  };
}
