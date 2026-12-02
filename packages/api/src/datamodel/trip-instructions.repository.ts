import { and, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import { tripMemberships, trips } from "../schema";
import type { DatabaseTransaction } from "../source-imports/database.types";

export type TripInstructions = typeof trips.$inferSelect.instructions;
const instructionFields = {
  instructions: trips.instructions,
  version: trips.instructionsVersion,
};

export async function listTripInstructions(
  database: Pick<AppDatabase, "select">,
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

export async function writeTripInstructions(
  transaction: DatabaseTransaction,
  tripId: string,
  version: number,
  instructions: TripInstructions,
) {
  const [result] = await transaction
    .update(trips)
    .set({
      instructions,
      instructionsVersion: sql`${trips.instructionsVersion} + 1`,
    })
    .where(and(eq(trips.id, tripId), eq(trips.instructionsVersion, version)))
    .returning(instructionFields);
  return result ?? null;
}
