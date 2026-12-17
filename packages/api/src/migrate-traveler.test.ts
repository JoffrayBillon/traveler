import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { expect, it } from "vitest";
import { createManagersStore } from "./managers";
import { migrateTraveler } from "./migrate-traveler";
import * as schema from "./schema";

const folder = fileURLToPath(new URL("../drizzle", import.meta.url));
it("keeps a fresh installation empty and provisions its first manager explicitly", async () => {
  const client = createClient({ url: "file::memory:" });
  try {
    const database = drizzle({ client, schema });
    await migrateTraveler(database, folder);
    expect(await database.select().from(schema.users)).toEqual([]);
    expect(await database.select().from(schema.trips)).toEqual([]);
    await database
      .insert(schema.trips)
      .values({ id: "fixture", name: "Fixture" });
    const manager = await createManagersStore(database).create({
      tripId: "fixture",
      email: "manager@example.test",
      firstName: "Fixture",
      lastName: "Manager",
    });
    await migrateTraveler(database, folder);
    expect(await database.select().from(schema.tripMemberships)).toEqual([
      expect.objectContaining({ userId: manager.userId, role: "manager" }),
    ]);
  } finally {
    client.close();
  }
});

it("preserves existing users, trips and every row of the previous migration journal", async () => {
  const client = createClient({ url: "file::memory:" });
  try {
    const database = drizzle({ client, schema });
    await migrate(database, { migrationsFolder: folder });
    const managers = await database
      .select({
        id: schema.tripMemberships.id,
        role: schema.tripMemberships.role,
      })
      .from(schema.tripMemberships);
    const journal = () =>
      client.execute(
        "SELECT id, hash, created_at FROM __drizzle_migrations ORDER BY created_at",
      );
    const previous = (await journal()).rows;
    expect(managers).toEqual([expect.objectContaining({ role: "manager" })]);
    await migrateTraveler(database, folder);
    expect((await journal()).rows).toEqual(previous);
    expect(
      await database
        .select({
          id: schema.tripMemberships.id,
          role: schema.tripMemberships.role,
        })
        .from(schema.tripMemberships),
    ).toEqual(managers);
  } finally {
    client.close();
  }
});
