import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "../../auth";
import { recordRoomAssignmentHistory } from "../../datamodel/room-assignment-history.repository";
import { staleRoomRequestsForRooms } from "../../datamodel/room-request.repository";
import {
  getTripMembershipRole,
  getTripWriteDenial,
} from "../../datamodel/trip-membership.repository";
import * as schema from "../../schema";
import { reconcileTrainTicketSeats } from "../tickets/train-ticket-pool";

export async function staffMoveTraveler(
  database: AppDatabase,
  tripId: string,
  userId: string,
  expectedRoomId: string | null,
  targetRoomId: string,
  actorUserId: string,
  exchangeWithUserId?: string,
) {
  return database.transaction(async (transaction) => {
    const denial = await getTripWriteDenial(
      transaction,
      tripId,
      actorUserId,
      "staff",
    );
    if (denial) return { error: denial };
    const [traveler] = await transaction
      .select({ userId: schema.tripMemberships.userId })
      .from(schema.tripMemberships)
      .where(
        and(
          eq(schema.tripMemberships.tripId, tripId),
          eq(schema.tripMemberships.userId, userId),
        ),
      )
      .limit(1);
    const [targetRoom] = await transaction
      .select()
      .from(schema.rooms)
      .where(
        and(eq(schema.rooms.tripId, tripId), eq(schema.rooms.id, targetRoomId)),
      )
      .limit(1);
    if (!traveler || !targetRoom) return { error: "not_found" as const };
    const [current] = await transaction
      .select({
        id: schema.roomAssignments.id,
        roomId: schema.roomAssignments.roomId,
      })
      .from(schema.roomAssignments)
      .where(
        and(
          eq(schema.roomAssignments.tripId, tripId),
          eq(schema.roomAssignments.userId, userId),
        ),
      )
      .limit(1);
    const currentRoomId = current?.roomId ?? null;
    if (currentRoomId !== expectedRoomId)
      return { error: "room_composition_changed" as const };
    if (currentRoomId === targetRoomId) {
      return exchangeWithUserId
        ? { error: "room_composition_changed" as const }
        : { status: "unchanged" as const };
    }
    const targetOccupants = await transaction
      .select({
        id: schema.roomAssignments.id,
        userId: schema.roomAssignments.userId,
      })
      .from(schema.roomAssignments)
      .where(
        and(
          eq(schema.roomAssignments.tripId, tripId),
          eq(schema.roomAssignments.roomId, targetRoomId),
        ),
      );
    const changedRooms = [targetRoomId];
    let historyChanges: {
      userId: string;
      fromRoomId: string | null;
      toRoomId: string | null;
    }[];
    let status: "moved" | "exchanged";

    if (exchangeWithUserId) {
      if (!currentRoomId || !current)
        return { error: "room_composition_changed" as const };
      const [sourceRoom] = await transaction
        .select({ id: schema.rooms.id })
        .from(schema.rooms)
        .where(
          and(
            eq(schema.rooms.tripId, tripId),
            eq(schema.rooms.id, currentRoomId),
          ),
        )
        .limit(1);
      const exchangeOccupant = targetOccupants.find(
        ({ userId: occupantId }) => occupantId === exchangeWithUserId,
      );
      if (
        !sourceRoom ||
        exchangeWithUserId === userId ||
        !exchangeOccupant ||
        targetOccupants.length < targetRoom.capacity
      )
        return { error: "room_composition_changed" as const };

      changedRooms.push(currentRoomId);
      await transaction
        .update(schema.roomAssignments)
        .set({ roomId: targetRoomId })
        .where(eq(schema.roomAssignments.id, current.id));
      await transaction
        .update(schema.roomAssignments)
        .set({ roomId: currentRoomId })
        .where(eq(schema.roomAssignments.id, exchangeOccupant.id));

      historyChanges = [
        { userId, fromRoomId: currentRoomId, toRoomId: targetRoomId },
        {
          userId: exchangeWithUserId,
          fromRoomId: targetRoomId,
          toRoomId: currentRoomId,
        },
      ];
      status = "exchanged";
    } else {
      if (targetOccupants.length >= targetRoom.capacity)
        return { error: "room_capacity_exceeded" as const };
      if (currentRoomId) {
        changedRooms.push(currentRoomId);
        await transaction
          .delete(schema.roomAssignments)
          .where(
            and(
              eq(schema.roomAssignments.tripId, tripId),
              eq(schema.roomAssignments.userId, userId),
            ),
          );
      }
      await transaction.insert(schema.roomAssignments).values({
        id: randomUUID(),
        tripId,
        roomId: targetRoomId,
        userId,
      });

      if (currentRoomId) {
        const [sourceRoom] = await transaction
          .select({
            capacity: schema.rooms.capacity,
            isLocked: schema.rooms.isLocked,
          })
          .from(schema.rooms)
          .where(
            and(
              eq(schema.rooms.tripId, tripId),
              eq(schema.rooms.id, currentRoomId),
            ),
          )
          .limit(1);
        if (sourceRoom?.isLocked) {
          const remainingOccupants = await transaction
            .select({ userId: schema.roomAssignments.userId })
            .from(schema.roomAssignments)
            .where(
              and(
                eq(schema.roomAssignments.tripId, tripId),
                eq(schema.roomAssignments.roomId, currentRoomId),
              ),
            );
          if (remainingOccupants.length < sourceRoom.capacity)
            await transaction
              .update(schema.rooms)
              .set({ isLocked: false })
              .where(
                and(
                  eq(schema.rooms.tripId, tripId),
                  eq(schema.rooms.id, currentRoomId),
                ),
              );
        }
      }

      historyChanges = [
        { userId, fromRoomId: currentRoomId, toRoomId: targetRoomId },
      ];
      status = "moved";
    }

    for (const roomId of new Set(changedRooms)) {
      const genders = await transaction
        .select({ gender: schema.tripMemberships.gender })
        .from(schema.roomAssignments)
        .innerJoin(
          schema.tripMemberships,
          and(
            eq(schema.tripMemberships.tripId, schema.roomAssignments.tripId),
            eq(schema.tripMemberships.userId, schema.roomAssignments.userId),
          ),
        )
        .where(
          and(
            eq(schema.roomAssignments.tripId, tripId),
            eq(schema.roomAssignments.roomId, roomId),
            eq(schema.tripMemberships.genderConfirmed, true),
          ),
        );
      const knownGenders = new Set(
        genders
          .map(({ gender }) => gender)
          .filter((gender): gender is "M" | "F" => gender !== null),
      );
      await transaction
        .update(schema.rooms)
        .set({
          compositionVersion: sql`${schema.rooms.compositionVersion} + 1`,
          genderPolicy:
            knownGenders.size > 1
              ? "mixed"
              : knownGenders.size === 1
                ? "single_gender"
                : "unset",
        })
        .where(
          and(eq(schema.rooms.tripId, tripId), eq(schema.rooms.id, roomId)),
        );
    }
    await staleRoomRequestsForRooms(transaction, tripId, changedRooms);
    await reconcileTrainTicketSeats(transaction, tripId);
    await recordRoomAssignmentHistory(
      transaction,
      tripId,
      actorUserId,
      "organizer_move",
      historyChanges,
    );
    return { status };
  });
}

export async function staffUnassignTraveler(
  database: AppDatabase,
  tripId: string,
  userId: string,
  expectedRoomId: string,
  actorUserId: string,
) {
  return database.transaction(async (transaction) => {
    const denial = await getTripWriteDenial(
      transaction,
      tripId,
      actorUserId,
      "staff",
    );
    if (denial) return { error: denial };
    const [traveler] = await transaction
      .select({ userId: schema.tripMemberships.userId })
      .from(schema.tripMemberships)
      .where(
        and(
          eq(schema.tripMemberships.tripId, tripId),
          eq(schema.tripMemberships.userId, userId),
        ),
      )
      .limit(1);
    const [current] = await transaction
      .select({ roomId: schema.roomAssignments.roomId })
      .from(schema.roomAssignments)
      .where(
        and(
          eq(schema.roomAssignments.tripId, tripId),
          eq(schema.roomAssignments.userId, userId),
        ),
      )
      .limit(1);
    if (!traveler) return { error: "not_found" as const };
    if (current?.roomId !== expectedRoomId)
      return { error: "room_composition_changed" as const };
    const [room] = await transaction
      .select({
        capacity: schema.rooms.capacity,
        isLocked: schema.rooms.isLocked,
      })
      .from(schema.rooms)
      .where(
        and(
          eq(schema.rooms.tripId, tripId),
          eq(schema.rooms.id, expectedRoomId),
        ),
      )
      .limit(1);
    if (!room) return { error: "not_found" as const };

    await transaction
      .delete(schema.roomAssignments)
      .where(
        and(
          eq(schema.roomAssignments.tripId, tripId),
          eq(schema.roomAssignments.userId, userId),
          eq(schema.roomAssignments.roomId, expectedRoomId),
        ),
      );

    const remainingAssignments = await transaction
      .select({
        gender: schema.tripMemberships.gender,
        genderConfirmed: schema.tripMemberships.genderConfirmed,
      })
      .from(schema.roomAssignments)
      .innerJoin(
        schema.tripMemberships,
        and(
          eq(schema.tripMemberships.tripId, schema.roomAssignments.tripId),
          eq(schema.tripMemberships.userId, schema.roomAssignments.userId),
        ),
      )
      .where(
        and(
          eq(schema.roomAssignments.tripId, tripId),
          eq(schema.roomAssignments.roomId, expectedRoomId),
        ),
      );
    const genders = new Set(
      remainingAssignments
        .filter(({ genderConfirmed }) => genderConfirmed)
        .map(({ gender }) => gender)
        .filter((gender): gender is "M" | "F" => gender !== null),
    );
    await transaction
      .update(schema.rooms)
      .set({
        compositionVersion: sql`${schema.rooms.compositionVersion} + 1`,
        genderPolicy:
          genders.size > 1
            ? "mixed"
            : genders.size === 1
              ? "single_gender"
              : "unset",
        ...(room.isLocked && remainingAssignments.length < room.capacity
          ? { isLocked: false }
          : {}),
      })
      .where(
        and(
          eq(schema.rooms.tripId, tripId),
          eq(schema.rooms.id, expectedRoomId),
        ),
      );
    await staleRoomRequestsForRooms(transaction, tripId, [expectedRoomId]);
    await recordRoomAssignmentHistory(
      transaction,
      tripId,
      actorUserId,
      "organizer_move",
      [{ userId, fromRoomId: expectedRoomId, toRoomId: null }],
    );
    return { status: "unassigned" as const };
  });
}

export async function setRoomLocked(
  database: AppDatabase,
  tripId: string,
  roomId: string,
  userId: string,
  locked: boolean,
) {
  return database.transaction(async (transaction) => {
    const member = await getTripMembershipRole(transaction, tripId, userId);
    if (!member) return { error: "not_found" as const };
    const [room] = await transaction
      .select({
        isLocked: schema.rooms.isLocked,
        capacity: schema.rooms.capacity,
      })
      .from(schema.rooms)
      .where(and(eq(schema.rooms.tripId, tripId), eq(schema.rooms.id, roomId)))
      .limit(1);
    if (!room) return { error: "not_found" as const };
    if (member.role === "traveler") {
      const [occupancy] = await transaction
        .select({ userId: schema.roomAssignments.userId })
        .from(schema.roomAssignments)
        .where(
          and(
            eq(schema.roomAssignments.tripId, tripId),
            eq(schema.roomAssignments.roomId, roomId),
            eq(schema.roomAssignments.userId, userId),
          ),
        )
        .limit(1);
      if (!occupancy) return { error: "forbidden" as const };
    }
    if (room.isLocked === locked) return { locked };
    if (locked) {
      const occupants = await transaction
        .select({ userId: schema.roomAssignments.userId })
        .from(schema.roomAssignments)
        .where(
          and(
            eq(schema.roomAssignments.tripId, tripId),
            eq(schema.roomAssignments.roomId, roomId),
          ),
        );
      if (occupants.length < room.capacity)
        return { error: "room_must_be_full_to_lock" as const };
    }
    await transaction
      .update(schema.rooms)
      .set({ isLocked: locked })
      .where(and(eq(schema.rooms.tripId, tripId), eq(schema.rooms.id, roomId)));
    if (locked) await staleRoomRequestsForRooms(transaction, tripId, [roomId]);
    return { locked };
  });
}
