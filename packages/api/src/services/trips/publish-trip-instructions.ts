import type { AppDatabase } from "../../auth";
import {
  listTripInstructions,
  type TripInstructions,
  writeTripInstructions,
} from "../../datamodel/trip-instructions.repository";
import { getTripMembershipRole } from "../../datamodel/trip-membership.repository";

export function publishTripInstructions(
  database: AppDatabase,
  tripId: string,
  userId: string,
  version: number,
  instructions: TripInstructions,
) {
  return database.transaction(async (transaction) => {
    const membership = await getTripMembershipRole(transaction, tripId, userId);
    if (!membership) return { error: "not_found" as const };
    if (membership.role === "traveler") return { error: "forbidden" as const };
    const current = await listTripInstructions(transaction, tripId, userId);
    if (current?.version !== version)
      return { error: "trip_instructions_changed" as const };
    const plainMessages = new Map(
      current.instructions
        .filter(({ format }) => !format)
        .map(({ id, message }) => [id, message]),
    );
    if (
      instructions.some(
        ({ id, message, format }) =>
          !format && plainMessages.get(id) !== message,
      )
    )
      return { error: "invalid_trip_instructions" as const };
    const saved = await writeTripInstructions(
      transaction,
      tripId,
      version,
      instructions,
    );
    return saved ?? { error: "trip_instructions_changed" as const };
  });
}
