import { and, eq, sql } from "drizzle-orm";
import type { AppDatabase } from "../auth";
import { revokeMagicLinksForAddress } from "../datamodel/magic-link.repository";
import {
  canAssistAccount,
  recordParticipantAssistance,
} from "../datamodel/participant-assistance.repository";
import {
  createTravelerMembership,
  appointCompanion as persistCompanion,
} from "../datamodel/participant-creation.repository";
import { getTripWriteDenial } from "../datamodel/trip-membership.repository";
import { normalizeEmail } from "../email";
import * as schema from "../schema";

type ParticipantTransaction = Parameters<
  Parameters<AppDatabase["transaction"]>[0]
>[0];

export async function updateParticipantRole(
  database: AppDatabase,
  tripId: string,
  userId: string,
  role: "traveler" | "companion" | "manager",
  actorId: string,
) {
  return database.transaction(async (transaction) => {
    const denial = await getTripWriteDenial(
      transaction,
      tripId,
      actorId,
      "manager",
    );
    if (denial) return denial;
    if (userId === actorId) return "cannot_change_own_role" as const;
    return updateParticipantRoleInTransaction(
      transaction,
      tripId,
      userId,
      role,
    );
  });
}

export async function updateParticipantRoleInTransaction(
  transaction: ParticipantTransaction,
  tripId: string,
  userId: string,
  role: "traveler" | "companion" | "manager",
) {
  const [current] = await transaction
    .select({ role: schema.tripMemberships.role })
    .from(schema.tripMemberships)
    .where(
      and(
        eq(schema.tripMemberships.tripId, tripId),
        eq(schema.tripMemberships.userId, userId),
      ),
    )
    .limit(1);
  if (!current) return "not_found" as const;

  if (current.role === "manager" && role !== "manager") {
    const managers = await transaction
      .select({ userId: schema.tripMemberships.userId })
      .from(schema.tripMemberships)
      .where(
        and(
          eq(schema.tripMemberships.tripId, tripId),
          eq(schema.tripMemberships.role, "manager"),
        ),
      );
    if (managers.length <= 1) return "last_manager_required" as const;
  }

  await transaction
    .update(schema.tripMemberships)
    .set({ role })
    .where(
      and(
        eq(schema.tripMemberships.tripId, tripId),
        eq(schema.tripMemberships.userId, userId),
      ),
    );
  return "updated" as const;
}

export async function createTravelerParticipant(
  database: AppDatabase,
  tripId: string,
  body: unknown,
  actorId: string,
) {
  const parsed = parseParticipantIdentity(body, 320);
  if (!parsed) return { error: "invalid_participant" } as const;
  return createTravelerMembership(
    database,
    tripId,
    parsed.email,
    parsed.firstName,
    parsed.lastName,
    actorId,
  );
}

export async function appointTripCompanion(
  database: AppDatabase,
  tripId: string,
  body: unknown,
  actorId: string,
) {
  const parsed = parseParticipantIdentity(body);
  if (!parsed) return { error: "invalid_companion" } as const;
  return persistCompanion(
    database,
    tripId,
    parsed.email,
    parsed.firstName,
    parsed.lastName,
    actorId,
  );
}

function parseParticipantIdentity(body: unknown, maxEmailLength?: number) {
  const input =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  const email =
    typeof input.email === "string" ? normalizeEmail(input.email) : "";
  const firstName =
    typeof input.firstName === "string" ? input.firstName.trim() : "";
  const lastName =
    typeof input.lastName === "string" ? input.lastName.trim() : "";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    (maxEmailLength !== undefined && email.length > maxEmailLength) ||
    !firstName ||
    !lastName ||
    firstName.length > 100 ||
    lastName.length > 100
  )
    return null;
  return { email, firstName, lastName };
}

export async function updateParticipantEmail(
  database: AppDatabase,
  tripId: string,
  userId: string,
  rawEmail: string,
  actorId: string,
) {
  return database.transaction(async (transaction) => {
    const denial = await getTripWriteDenial(
      transaction,
      tripId,
      actorId,
      "manager",
    );
    if (denial) return { status: denial };
    return updateParticipantEmailInTransaction(
      transaction,
      tripId,
      userId,
      rawEmail,
      actorId,
    );
  });
}

export async function updateParticipantEmailInTransaction(
  transaction: ParticipantTransaction,
  tripId: string,
  userId: string,
  rawEmail: string,
  actorId: string,
) {
  const email = normalizeEmail(rawEmail);
  const [target] = await transaction
    .select({ email: schema.users.email })
    .from(schema.tripMemberships)
    .innerJoin(schema.users, eq(schema.tripMemberships.userId, schema.users.id))
    .where(
      and(
        eq(schema.tripMemberships.tripId, tripId),
        eq(schema.tripMemberships.userId, userId),
      ),
    )
    .limit(1);
  if (!target) return { status: "not_found" } as const;

  const oldEmail = normalizeEmail(target.email);
  if (oldEmail === email) return { status: "unchanged", email } as const;
  if (!(await canAssistAccount(transaction, tripId, userId)))
    return { status: "forbidden" } as const;
  const [collision] = await transaction
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(
      and(
        sql<string>`lower(${schema.users.email}) = ${email}`,
        sql`${schema.users.id} <> ${userId}`,
      ),
    )
    .limit(1);
  if (collision) return { status: "email_in_use" } as const;

  await transaction
    .update(schema.users)
    .set({ email, emailVerified: false, updatedAt: new Date() })
    .where(eq(schema.users.id, userId));
  await transaction
    .delete(schema.sessions)
    .where(eq(schema.sessions.userId, userId));
  await revokeMagicLinksForAddress(transaction, oldEmail);
  await recordParticipantAssistance(transaction, {
    tripId,
    actorUserId: actorId,
    targetUserId: userId,
    kind: "email_change",
  });
  return { status: "updated", email } as const;
}
