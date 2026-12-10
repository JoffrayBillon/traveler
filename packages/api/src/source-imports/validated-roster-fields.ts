import { inArray, sql } from "drizzle-orm";
import { normalizeEmail } from "../email";
import { type tripRegistrations, users } from "../schema";
import type { ValidatedRosterRow } from "../source-import/types";
import type { DatabaseExecutor } from "./database.types";
import { DuplicateNormalizedEmailError } from "./errors";
import { compareRegistrationFields } from "./registration-preview";

type Registration = typeof tripRegistrations.$inferSelect;

export async function resolveValidatedRosterAccounts(
  database: DatabaseExecutor,
  rows: ValidatedRosterRow[],
  registrations: ReadonlyMap<string, Registration>,
) {
  const emails = [
    ...new Set(
      rows
        .filter((row) => !registrations.get(row.reference)?.userId)
        .map((row) => normalizeEmail(row.email)),
    ),
  ];
  const byEmail = new Map<string, string>();
  if (!emails.length) return byEmail;
  const matchingUsers = await database
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(inArray(sql<string>`lower(${users.email})`, emails));
  for (const user of matchingUsers) {
    const email = normalizeEmail(user.email);
    if (byEmail.has(email)) throw new DuplicateNormalizedEmailError();
    byEmail.set(email, user.id);
  }
  return byEmail;
}

const fields = [
  "status",
  "sourceEmail",
  "firstName",
  "lastName",
  "gender",
  "activityProfile",
  "paymentStatus",
  "amountPaidMinor",
  "amountDueMinor",
] as const;

export function planValidatedRosterRow(
  row: ValidatedRosterRow,
  current: Registration | undefined,
) {
  const linked = current?.userId ? current : undefined;
  const values = {
    status: "validated" as const,
    sourceEmail: linked?.sourceEmail ?? normalizeEmail(row.email),
    firstName: linked?.firstName ?? row.firstName,
    lastName: linked?.lastName ?? row.lastName,
    gender: linked ? linked.gender : (row.gender ?? current?.gender ?? null),
    activityProfile: linked
      ? linked.activityProfile
      : (current?.activityProfile ?? row.activityProfile),
    paymentStatus: row.paymentStatus ?? current?.paymentStatus ?? null,
    amountPaidMinor: row.amountPaidMinor ?? current?.amountPaidMinor ?? null,
    amountDueMinor: row.amountDueMinor ?? current?.amountDueMinor ?? null,
  };
  const changes = compareRegistrationFields(fields, current, values);
  const action = !linked ? "added" : changes.length ? "updated" : "unchanged";
  return { values, changes, action };
}
