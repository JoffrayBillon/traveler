import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { AuthServices } from "../auth";
import { getTripLogoAccess } from "../datamodel/trip-logo.repository";
import type { TicketBlobStorage } from "../ports/ticket-storage";
import { getSession } from "../services/auth/get-session";
import { normalizeTripLogo } from "../services/trips/normalize-trip-logo";
import {
  removeTripLogo,
  replaceTripLogo,
  TripLogoAuthorizationChangedError,
  tripLogoMaximumSize,
} from "../services/trips/trip-logo";

const tripLogoRequestBodyLimit = bodyLimit({
  maxSize: tripLogoMaximumSize + 64 * 1024,
  onError: (context) => context.json({ error: "trip_logo_too_large" }, 413),
});

export function registerTripLogoEndpoints(
  app: Hono,
  getAuthServices: () => AuthServices | undefined,
  storage: TicketBlobStorage,
  storageAvailable: () => boolean,
) {
  app.get("/api/trips/:tripId/logo", async (context) => {
    context.header("Cache-Control", "private, no-store");
    const services = getAuthServices();
    if (!services) return context.json({ error: "service_unavailable" }, 503);
    const session = await getSession(services, context.req.raw.headers);
    if (!session) return context.json({ error: "unauthorized" }, 401);

    const tripId = context.req.param("tripId");
    const logo = await getTripLogoAccess(
      services.database,
      tripId,
      session.user.id,
    );
    if (!logo) return context.json({ error: "not_found" }, 404);
    const requestedVersion = context.req.query("v");
    if (
      !logo.logoVersion ||
      !logo.logoBlobPath ||
      !logo.logoContentType ||
      (requestedVersion !== undefined && requestedVersion !== logo.logoVersion)
    )
      return context.json({ error: "not_found" }, 404);
    if (!storageAvailable())
      return context.json({ error: "trip_logo_unavailable" }, 503);

    try {
      const blob = await storage.get(logo.logoBlobPath, { access: "private" });
      if (!blob || blob.statusCode === 404)
        return context.json({ error: "not_found" }, 404);
      if (blob.statusCode !== 200 || !blob.stream)
        return context.json({ error: "trip_logo_unavailable" }, 503);
      return new Response(blob.stream, {
        headers: {
          "Content-Type": logo.logoContentType,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    } catch {
      return context.json({ error: "trip_logo_unavailable" }, 503);
    }
  });

  app.put(
    "/api/trips/:tripId/logo",
    tripLogoRequestBodyLimit,
    async (context) => {
      context.header("Cache-Control", "no-store");
      const services = getAuthServices();
      if (!services) return context.json({ error: "service_unavailable" }, 503);
      const session = await getSession(services, context.req.raw.headers);
      if (!session) return context.json({ error: "unauthorized" }, 401);

      const tripId = context.req.param("tripId");
      const access = await getTripLogoAccess(
        services.database,
        tripId,
        session.user.id,
      );
      if (!access) return context.json({ error: "not_found" }, 404);
      if (access.role !== "manager")
        return context.json({ error: "forbidden" }, 403);

      let form: FormData;
      try {
        form = await context.req.formData();
      } catch {
        return context.json({ error: "invalid_trip_logo" }, 400);
      }
      const file = form.get("file");
      if (!(file instanceof File) || file.size < 1)
        return context.json({ error: "invalid_trip_logo" }, 400);
      if (file.size > tripLogoMaximumSize)
        return context.json({ error: "trip_logo_too_large" }, 413);

      if (!storageAvailable())
        return context.json({ error: "trip_logo_unavailable" }, 503);

      try {
        const logo = await normalizeTripLogo(file);
        if (!logo) return context.json({ error: "invalid_trip_logo" }, 400);
        const result = await replaceTripLogo(
          services.database,
          storage,
          tripId,
          session.user.id,
          logo,
        );
        return context.json(result);
      } catch (error) {
        if (error instanceof TripLogoAuthorizationChangedError)
          return context.json(
            { error: error.reason },
            error.reason === "not_found" ? 404 : 403,
          );
        return context.json({ error: "trip_logo_unavailable" }, 503);
      }
    },
  );

  app.delete("/api/trips/:tripId/logo", async (context) => {
    context.header("Cache-Control", "no-store");
    const services = getAuthServices();
    if (!services) return context.json({ error: "service_unavailable" }, 503);
    const session = await getSession(services, context.req.raw.headers);
    if (!session) return context.json({ error: "unauthorized" }, 401);

    const tripId = context.req.param("tripId");
    const access = await getTripLogoAccess(
      services.database,
      tripId,
      session.user.id,
    );
    if (!access) return context.json({ error: "not_found" }, 404);
    if (access.role !== "manager")
      return context.json({ error: "forbidden" }, 403);
    if (!storageAvailable())
      return context.json({ error: "trip_logo_unavailable" }, 503);

    try {
      const result = await removeTripLogo(
        services.database,
        storage,
        tripId,
        session.user.id,
      );
      if (!result.ok)
        return context.json(
          { error: result.reason },
          result.reason === "not_found" ? 404 : 403,
        );
      return context.json({ logoVersion: null });
    } catch {
      return context.json({ error: "trip_logo_unavailable" }, 503);
    }
  });
}
