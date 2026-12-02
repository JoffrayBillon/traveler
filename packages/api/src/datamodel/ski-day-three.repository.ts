import { and, eq } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import { travelerDetails, tripMemberships, trips } from "../schema";
import type { DatabaseTransaction } from "../source-imports/database.types";

type Reader = Pick<AppDatabase, "select">;

export async function readSkiDayThreeState(
  database: Reader,
  tripId: string,
  userId: string,
) {
  const [state] = await database
    .select({
      deadline: trips.skiDayThreeDeadline,
      role: tripMemberships.role,
      status: tripMemberships.skiDayThreeRequest,
      activity: travelerDetails.activityProfile,
      included: travelerDetails.skiDayThree,
    })
    .from(tripMemberships)
    .innerJoin(trips, eq(trips.id, tripMemberships.tripId))
    .leftJoin(
      travelerDetails,
      and(
        eq(travelerDetails.tripId, tripMemberships.tripId),
        eq(travelerDetails.userId, tripMemberships.userId),
      ),
    )
    .where(
      and(
        eq(tripMemberships.tripId, tripId),
        eq(tripMemberships.userId, userId),
      ),
    )
    .limit(1);
  return state ?? null;
}

export function listSkiDayThreeRequests(database: Reader, tripId: string) {
  return database
    .select({
      userId: tripMemberships.userId,
      firstName: tripMemberships.firstName,
      lastName: tripMemberships.lastName,
    })
    .from(tripMemberships)
    .where(
      and(
        eq(tripMemberships.tripId, tripId),
        eq(tripMemberships.skiDayThreeRequest, "pending"),
      ),
    )
    .orderBy(tripMemberships.lastName, tripMemberships.firstName);
}

export async function writeSkiDayThreeDeadline(
  transaction: DatabaseTransaction,
  tripId: string,
  deadline: string | null,
) {
  await transaction
    .update(trips)
    .set({ skiDayThreeDeadline: deadline })
    .where(eq(trips.id, tripId));
}

export async function writeSkiDayThreeRequest(
  transaction: DatabaseTransaction,
  tripId: string,
  userId: string,
  status: "pending" | "rejected" | null,
) {
  await transaction
    .update(tripMemberships)
    .set({ skiDayThreeRequest: status })
    .where(
      and(
        eq(tripMemberships.tripId, tripId),
        eq(tripMemberships.userId, userId),
      ),
    );
}

export async function includeSkiDayThree(
  transaction: DatabaseTransaction,
  tripId: string,
  userId: string,
) {
  await transaction
    .update(travelerDetails)
    .set({ skiDayThree: true, updatedAt: new Date() })
    .where(
      and(
        eq(travelerDetails.tripId, tripId),
        eq(travelerDetails.userId, userId),
      ),
    );
}
