import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { AppDatabase } from "./auth";

export async function migrateTraveler(
  database: AppDatabase,
  migrationsFolder: string,
) {
  const staging = await mkdtemp(join(tmpdir(), "traveler-migrations-"));
  try {
    await cp(migrationsFolder, staging, { recursive: true });
    // Preserve the published migration and historical journal. A pending 0012 no longer seeds an account.
    await writeFile(
      join(staging, "0012_bootstrap_empty_site.sql"),
      "SELECT 1;\n",
      { flag: "w" },
    );
    await migrate(database, { migrationsFolder: staging });
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
