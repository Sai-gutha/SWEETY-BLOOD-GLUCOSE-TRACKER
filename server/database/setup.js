import { pool, setup } from "../src/db.js";
try {
  await setup();
} finally {
  await pool.end();
}
