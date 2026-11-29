import { and, eq } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import * as schema from "../schema";
import type { DatabaseTransaction } from "../source-imports/database.types";

export async function queueTripLogoBlobDeletion(
  transaction: DatabaseTransaction,
  blobPath: string,
) {
  await transaction
    .insert(schema.pendingTicketBlobDeletions)
    .values({ blobPath, availableAt: 0 })
    .onConflictDoNothing();
}

export async function getTripLogoAccess(
  database: Pick<AppDatabase, "select">,
  tripId: string,
  userId: string,
) {
  const [trip] = await database
    .select({
      role: schema.tripMemberships.role,
      logoVersion: schema.trips.logoVersion,
      logoBlobPath: schema.trips.logoBlobPath,
      logoContentType: schema.trips.logoContentType,
    })
    .from(schema.trips)
    .innerJoin(
      schema.tripMemberships,
      and(
        eq(schema.tripMemberships.tripId, schema.trips.id),
        eq(schema.tripMemberships.userId, userId),
      ),
    )
    .where(eq(schema.trips.id, tripId))
    .limit(1);
  return trip ?? null;
}

export async function replaceTripLogoVersion(
  transaction: DatabaseTransaction,
  tripId: string,
  userId: string,
  logoVersion: string,
  logoBlobPath: string,
  logoContentType: string,
) {
  const access = await getTripLogoAccess(transaction, tripId, userId);
  if (!access) return { ok: false as const, reason: "not_found" as const };
  if (access.role !== "manager")
    return { ok: false as const, reason: "forbidden" as const };

  const [updated] = await transaction
    .update(schema.trips)
    .set({ logoVersion, logoBlobPath, logoContentType })
    .where(eq(schema.trips.id, tripId))
    .returning({ id: schema.trips.id });
  if (!updated) return { ok: false as const, reason: "not_found" as const };
  return {
    ok: true as const,
    previousBlobPath: access.logoBlobPath,
  };
}

export async function clearTripLogoVersion(
  transaction: DatabaseTransaction,
  tripId: string,
  userId: string,
) {
  const access = await getTripLogoAccess(transaction, tripId, userId);
  if (!access) return { ok: false as const, reason: "not_found" as const };
  if (access.role !== "manager")
    return { ok: false as const, reason: "forbidden" as const };
  if (!access.logoBlobPath)
    return { ok: true as const, previousBlobPath: null };

  const [updated] = await transaction
    .update(schema.trips)
    .set({ logoVersion: null, logoBlobPath: null, logoContentType: null })
    .where(eq(schema.trips.id, tripId))
    .returning({ id: schema.trips.id });
  if (!updated) return { ok: false as const, reason: "not_found" as const };
  return { ok: true as const, previousBlobPath: access.logoBlobPath };
}
