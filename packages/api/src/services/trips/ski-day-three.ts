import type { AppDatabase } from "../../auth";
import {
  includeSkiDayThree,
  listSkiDayThreeRequests,
  readSkiDayThreeState,
  writeSkiDayThreeDeadline,
  writeSkiDayThreeRequest,
} from "../../datamodel/ski-day-three.repository";
import { getTripMembershipRole } from "../../datamodel/trip-membership.repository";

const parisDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function isSkiDayThreeRequestOpen(deadline: string | null, now: Date) {
  return deadline !== null && parisDate.format(now) <= deadline;
}

export async function getSkiDayThreeView(
  database: AppDatabase,
  tripId: string,
  userId: string,
  includeRequests: boolean,
) {
  const state = await readSkiDayThreeState(database, tripId, userId);
  if (!state) return { error: "not_found" as const };
  if (includeRequests) {
    if (state.role === "traveler") return { error: "forbidden" as const };
    return {
      deadline: state.deadline,
      requests: await listSkiDayThreeRequests(database, tripId),
    };
  }
  const open = isSkiDayThreeRequestOpen(state.deadline, new Date());
  return { deadline: state.deadline, status: state.status, open };
}

export function submitSkiDayThreeRequest(
  database: AppDatabase,
  tripId: string,
  userId: string,
) {
  return database.transaction(async (transaction) => {
    const state = await readSkiDayThreeState(transaction, tripId, userId);
    if (!state) return { error: "not_found" as const };
    if (
      state.activity !== "ski" ||
      state.included ||
      state.status === "rejected"
    )
      return { error: "ski_day_three_not_eligible" as const };
    if (state.status === "pending") return { status: "pending" as const };
    if (!isSkiDayThreeRequestOpen(state.deadline, new Date()))
      return { error: "ski_day_three_closed" as const };
    await writeSkiDayThreeRequest(transaction, tripId, userId, "pending");
    return { status: "pending" as const };
  });
}

export function saveSkiDayThreeDeadline(
  database: AppDatabase,
  tripId: string,
  actorId: string,
  deadline: string | null,
) {
  return database.transaction(async (transaction) => {
    const actor = await getTripMembershipRole(transaction, tripId, actorId);
    if (!actor) return { error: "not_found" as const };
    if (actor.role !== "manager") return { error: "forbidden" as const };
    await writeSkiDayThreeDeadline(transaction, tripId, deadline);
    return { deadline };
  });
}

export function decideSkiDayThreeRequest(
  database: AppDatabase,
  tripId: string,
  actorId: string,
  travelerId: string,
  approve: boolean,
) {
  return database.transaction(async (transaction) => {
    const actor = await getTripMembershipRole(transaction, tripId, actorId);
    if (!actor) return { error: "not_found" as const };
    if (actor.role === "traveler") return { error: "forbidden" as const };
    const traveler = await readSkiDayThreeState(
      transaction,
      tripId,
      travelerId,
    );
    if (traveler?.status !== "pending") return { error: "not_found" as const };
    if (approve && traveler.activity !== "ski")
      return { error: "ski_day_three_not_eligible" as const };
    if (approve) await includeSkiDayThree(transaction, tripId, travelerId);
    await writeSkiDayThreeRequest(
      transaction,
      tripId,
      travelerId,
      approve ? null : "rejected",
    );
    return { status: approve ? ("approved" as const) : ("rejected" as const) };
  });
}
