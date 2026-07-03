import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { getSql } from './db';

const MIGRATIONS_DIR = join(import.meta.dir, 'migrations');

export async function migrate() {
  const sql = getSql();
  await sql`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now()
  )`;
  const applied = new Set(
    (await sql`SELECT name FROM schema_migrations`).map((r) => r.name),
  );
  const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const ddl = await Bun.file(join(MIGRATIONS_DIR, file)).text();
    await sql.begin(async (tx) => {
      await tx.unsafe(ddl);
      await tx`INSERT INTO schema_migrations (name) VALUES (${file})`;
    });
    console.log(`applied ${file}`);
  }
}

if (import.meta.main) {
  await migrate();
  process.exit(0);
}
