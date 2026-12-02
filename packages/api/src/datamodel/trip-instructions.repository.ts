import { and, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import { tripMemberships, trips } from "../schema";
import { getTripMembershipRole } from "./trip-membership.repository";

type Instructions = typeof trips.$inferSelect.instructions;
const instructionFields = {
  instructions: trips.instructions,
  version: trips.instructionsVersion,
};

export async function listTripInstructions(
  database: AppDatabase,
  tripId: string,
  userId: string,
) {
  const [result] = await database
    .select(instructionFields)
    .from(trips)
    .innerJoin(
      tripMemberships,
      and(
        eq(tripMemberships.tripId, trips.id),
        eq(tripMemberships.userId, userId),
      ),
    )
    .where(eq(trips.id, tripId))
    .limit(1);
  return result ?? null;
}

export function publishTripInstructions(
  database: AppDatabase,
  tripId: string,
  userId: string,
  version: number,
  instructions: Instructions,
) {
  return database.transaction(async (transaction) => {
    const membership = await getTripMembershipRole(transaction, tripId, userId);
    if (!membership) return { error: "not_found" as const };
    if (membership.role === "traveler") return { error: "forbidden" as const };

    const [result] = await transaction
      .update(trips)
      .set({
        instructions,
        instructionsVersion: sql`${trips.instructionsVersion} + 1`,
      })
      .where(and(eq(trips.id, tripId), eq(trips.instructionsVersion, version)))
      .returning(instructionFields);
    return result ?? { error: "trip_instructions_changed" as const };
  });
}
