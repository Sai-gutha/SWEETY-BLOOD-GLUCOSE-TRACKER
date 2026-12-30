import "dotenv/config";
import pg from "pg";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

const testing = process.env.NODE_ENV === "test";
const url = testing ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
if (
  !url ||
  (testing &&
    (!new URL(url).pathname.endsWith("_test") ||
      new URL(url).pathname === new URL(process.env.DATABASE_URL).pathname))
)
  throw Error(
    "Configure a separate database ending in _test for tests and DATABASE_URL for development.",
  );
pg.types.setTypeParser(1082, (date) => date);
export const pool = new pg.Pool({
  connectionString: url,
  connectionTimeoutMillis: 3000,
});
pool.on("error", () => console.error("Database connection lost"));
export async function setup() {
  const schema = await readFile(
    new URL("../database/schema.sql", import.meta.url),
    "utf8",
  );
  for (let i = 0; i < 10; i++) {
    try {
      const { rows } = await pool.query("SELECT current_database() AS db");
      if (testing && !rows[0].db.endsWith("_test"))
        throw Error("Unsafe test database");
      await pool.query(schema);
      return;
    } catch (error) {
      if (
        i === 9 ||
        !["ECONNREFUSED", "57P03", "ETIMEDOUT"].includes(error.code)
      )
        throw error;
      await delay(1500);
    }
  }
}
