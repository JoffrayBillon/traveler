import { normalizeEmail } from "../email";
import type { tripRegistrations } from "../schema";
import type { ValidatedRosterRow } from "../source-import/types";
import { compareRegistrationFields } from "./registration-preview";

type Registration = typeof tripRegistrations.$inferSelect;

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
