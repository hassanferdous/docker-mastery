import pg from "pg";
import { config } from "./config.js";

// The pool opens connections lazily and replaces broken ones, so the API
// recovers on its own when Postgres restarts or is recreated.
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  connectionTimeoutMillis: 5_000,
});

// Without this listener an idle client dying (e.g. Postgres restart) crashes the process.
pool.on("error", (err) => {
  console.error("[db] idle client error:", err.message);
});

export async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notes (
      id         SERIAL PRIMARY KEY,
      content    TEXT        NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}
