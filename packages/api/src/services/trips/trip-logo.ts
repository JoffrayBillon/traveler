import { randomUUID } from "node:crypto";
import type { AppDatabase } from "../../auth";
import { createTripLogoBlobPath } from "../../blob-path";
import {
  clearTripLogoVersion,
  replaceTripLogoVersion,
} from "../../datamodel/trip-logo.repository";
import type { TicketBlobStorage } from "../../ports/ticket-storage";
import { pendingTicketBlobDeletions } from "../../schema";
import type { DatabaseTransaction } from "../../source-imports/database.types";
import { deleteQueuedTicketBlobs } from "../tickets/delete-queued-ticket-blobs";
import { uploadPrivateTicket } from "../tickets/upload-private-ticket";

export const tripLogoMaximumSize = 2 * 1024 * 1024;

export class TripLogoAuthorizationChangedError extends Error {
  constructor(readonly reason: "not_found" | "forbidden") {
    super("Trip logo authorization changed during upload.");
    this.name = "TripLogoAuthorizationChangedError";
  }
}

export async function replaceTripLogo(
  database: AppDatabase,
  storage: TicketBlobStorage,
  tripId: string,
  userId: string,
  file: File,
) {
  const version = randomUUID();
  const path = createTripLogoBlobPath(tripId, version);
  let previousPath: string | undefined;

  await uploadPrivateTicket(
    database,
    storage,
    path,
    file,
    async (transaction) => {
      const result = await replaceTripLogoVersion(
        transaction,
        tripId,
        userId,
        version,
        path,
        file.type,
      );
      if (!result.ok)
        throw new TripLogoAuthorizationChangedError(result.reason);
      if (result.previousBlobPath) {
        previousPath = result.previousBlobPath;
        await queueBlobDeletion(transaction, previousPath);
      }
    },
  );

  if (previousPath)
    await deleteQueuedTicketBlobs(database, storage, [previousPath]);
  return { logoVersion: version };
}

export async function removeTripLogo(
  database: AppDatabase,
  storage: TicketBlobStorage,
  tripId: string,
  userId: string,
) {
  const result = await database.transaction(async (transaction) => {
    const removal = await clearTripLogoVersion(transaction, tripId, userId);
    if (!removal.ok) return removal;
    const previousPath = removal.previousBlobPath;
    if (previousPath) await queueBlobDeletion(transaction, previousPath);
    return { ok: true as const, previousPath };
  });

  if (!result.ok) return result;
  if (result.previousPath)
    await deleteQueuedTicketBlobs(database, storage, [result.previousPath]);
  return { ok: true as const, logoVersion: null };
}

async function queueBlobDeletion(
  transaction: DatabaseTransaction,
  blobPath: string,
) {
  await transaction
    .insert(pendingTicketBlobDeletions)
    .values({ blobPath, availableAt: 0 })
    .onConflictDoNothing();
}
