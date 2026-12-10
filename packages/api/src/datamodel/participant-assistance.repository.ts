import { randomUUID } from "node:crypto";
import { and, eq, inArray, or } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import {
  participantAssistance,
  sessions,
  tripMemberships,
  verifications,
} from "../schema";
import type { DatabaseTransaction } from "../source-imports/database.types";

export async function canAssistAccount(
  database: Pick<AppDatabase, "select">,
  tripId: string,
  userId: string,
) {
  const memberships = await database
    .select({ tripId: tripMemberships.tripId })
    .from(tripMemberships)
    .where(eq(tripMemberships.userId, userId))
    .limit(2);
  return memberships.length === 1 && memberships[0]?.tripId === tripId;
}

export function recordParticipantAssistance(
  transaction: DatabaseTransaction,
  values: Pick<
    typeof participantAssistance.$inferInsert,
    "tripId" | "actorUserId" | "targetUserId" | "kind" | "verificationId"
  >,
) {
  return transaction
    .insert(participantAssistance)
    .values({ ...values, id: randomUUID(), createdAt: new Date() });
}

export async function eraseParticipantAssistance(
  transaction: DatabaseTransaction,
  scope:
    | { tripIds: string[]; userIds?: string[] }
    | { tripIds?: never; userIds: string[] },
) {
  const condition = and(
    scope.tripIds
      ? inArray(participantAssistance.tripId, scope.tripIds)
      : undefined,
    scope.userIds
      ? or(
          inArray(participantAssistance.actorUserId, scope.userIds),
          inArray(participantAssistance.targetUserId, scope.userIds),
        )
      : undefined,
  );
  await transaction
    .delete(verifications)
    .where(
      inArray(
        verifications.id,
        transaction
          .select({ id: participantAssistance.verificationId })
          .from(participantAssistance)
          .where(condition),
      ),
    );
  await transaction
    .delete(sessions)
    .where(
      inArray(
        sessions.id,
        transaction
          .select({ id: participantAssistance.sessionId })
          .from(participantAssistance)
          .where(condition),
      ),
    );
  await transaction.delete(participantAssistance).where(condition);
}
