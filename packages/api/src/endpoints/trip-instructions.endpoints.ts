import type { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import type { AuthServices } from "../auth";
import { listTripInstructions } from "../datamodel/trip-instructions.repository";
import { getSession } from "../services/auth/get-session";
import { publishTripInstructions } from "../services/trips/publish-trip-instructions";

const instructionsInput = z.object({
  version: z.number().int().nonnegative(),
  instructions: z
    .array(
      z.object({
        id: z.string().regex(/^[a-zA-Z0-9-]{1,64}$/),
        message: z.string().trim().min(1).max(500),
        important: z.boolean(),
        format: z.literal("markdown").optional(),
      }),
    )
    .max(30)
    .refine(
      (items) => new Set(items.map(({ id }) => id)).size === items.length,
    ),
});

export function registerTripInstructionsEndpoints(
  app: Hono,
  getAuthServices: () => AuthServices | undefined,
) {
  app.on(
    ["GET", "PUT"],
    "/api/trips/:tripId/instructions",
    bodyLimit({
      maxSize: 128 * 1024,
      onError: (context) =>
        context.json({ error: "invalid_trip_instructions" }, 413),
    }),
    async (context) => {
      context.header("Cache-Control", "private, no-store");
      const services = getAuthServices();
      if (!services) return context.json({ error: "service_unavailable" }, 503);
      const session = await getSession(services, context.req.raw.headers);
      if (!session) return context.json({ error: "unauthorized" }, 401);
      const tripId = context.req.param("tripId");
      if (context.req.method === "GET") {
        const result = await listTripInstructions(
          services.database,
          tripId,
          session.user.id,
        );
        return result
          ? context.json(result)
          : context.json({ error: "not_found" }, 404);
      }

      const parsed = instructionsInput.safeParse(
        await context.req.json().catch(() => null),
      );
      if (!parsed.success)
        return context.json({ error: "invalid_trip_instructions" }, 400);

      const { version, instructions } = parsed.data;
      const result = await publishTripInstructions(
        services.database,
        tripId,
        session.user.id,
        version,
        instructions,
      );
      if (!("error" in result)) return context.json(result);
      if (result.error === "not_found") return context.json(result, 404);
      if (result.error === "forbidden") return context.json(result, 403);
      if (result.error === "invalid_trip_instructions")
        return context.json(result, 400);
      return context.json(result, 409);
    },
  );
}
