import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import type { AuthServices } from "../auth";
import { getSession } from "../services/auth/get-session";
import {
  decideSkiDayThreeRequest,
  getSkiDayThreeView,
  saveSkiDayThreeDeadline,
  submitSkiDayThreeRequest,
} from "../services/trips/ski-day-three";

const deadlineInput = z.object({ deadline: z.iso.date().nullable() });
const decisionInput = z.object({ approve: z.boolean() });

function respond<T extends object>(context: Context, result: T) {
  if ("error" in result) {
    if (result.error === "not_found") return context.json(result, 404);
    if (result.error === "forbidden") return context.json(result, 403);
    return context.json(result, 409);
  }
  return context.json(result);
}

export function registerSkiDayThreeEndpoints(
  app: Hono,
  getAuthServices: () => AuthServices | undefined,
) {
  const routes = new Hono<{
    Variables: { database: AuthServices["database"]; userId: string };
  }>().basePath("/api/trips/:tripId/ski-day-three");
  routes.use(
    "*",
    bodyLimit({
      maxSize: 4096,
      onError: (context) => context.json({ error: "request_too_large" }, 413),
    }),
  );
  routes.use("*", async (context, next) => {
    context.header("Cache-Control", "private, no-store");
    const services = getAuthServices();
    if (!services) return context.json({ error: "service_unavailable" }, 503);
    const session = await getSession(services, context.req.raw.headers);
    if (!session) return context.json({ error: "unauthorized" }, 401);
    if (context.req.method !== "GET") {
      const contentType = context.req
        .header("content-type")
        ?.split(";")[0]
        ?.trim()
        .toLowerCase();
      if (contentType !== "application/json")
        return context.json({ error: "unsupported_content_type" }, 415);
    }
    context.set("database", services.database);
    context.set("userId", session.user.id);
    await next();
  });

  routes.get("/", async (context) =>
    respond(
      context,
      await getSkiDayThreeView(
        context.var.database,
        context.req.param("tripId"),
        context.var.userId,
        false,
      ),
    ),
  );
  routes.get("/requests", async (context) =>
    respond(
      context,
      await getSkiDayThreeView(
        context.var.database,
        context.req.param("tripId"),
        context.var.userId,
        true,
      ),
    ),
  );
  routes.post("/", async (context) =>
    respond(
      context,
      await submitSkiDayThreeRequest(
        context.var.database,
        context.req.param("tripId"),
        context.var.userId,
      ),
    ),
  );
  routes.put("/deadline", async (context) => {
    const input = deadlineInput.safeParse(
      await context.req.json().catch(() => null),
    );
    if (!input.success)
      return context.json({ error: "invalid_ski_day_three_deadline" }, 400);
    return respond(
      context,
      await saveSkiDayThreeDeadline(
        context.var.database,
        context.req.param("tripId"),
        context.var.userId,
        input.data.deadline,
      ),
    );
  });
  routes.patch("/requests/:travelerId", async (context) => {
    const input = decisionInput.safeParse(
      await context.req.json().catch(() => null),
    );
    if (!input.success)
      return context.json({ error: "invalid_ski_day_three_decision" }, 400);
    return respond(
      context,
      await decideSkiDayThreeRequest(
        context.var.database,
        context.req.param("tripId"),
        context.var.userId,
        context.req.param("travelerId"),
        input.data.approve,
      ),
    );
  });
  app.route("/", routes);
}
