import { eq } from "drizzle-orm";
import type { AuthServices } from "../../auth";
import { canAssistAccount } from "../../datamodel/participant-assistance.repository";
import { participantAssistance } from "../../schema";

export async function getSession(
  services: AuthServices,
  headers: Headers,
): ReturnType<typeof services.auth.api.getSession> {
  const session = await services.auth.api.getSession({ headers });
  if (!session) return null;
  const [record] = await services.database
    .select({ tripId: participantAssistance.tripId })
    .from(participantAssistance)
    .where(eq(participantAssistance.sessionId, session.session.id))
    .limit(1);
  if (
    record &&
    !(await canAssistAccount(services.database, record.tripId, session.user.id))
  )
    return null;
  return session;
}
