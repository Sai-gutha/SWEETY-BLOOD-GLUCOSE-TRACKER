import bcrypt from "bcrypt";
import { pool } from "../src/db.js";
import { today } from "../src/utils.js";
import { slots } from "../../shared/validation.js";
if (
  process.env.NODE_ENV !== "development" ||
  !["localhost", "127.0.0.1", "db"].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error("Seed only a local development database");
const client = await pool.connect();
try {
  await client.query("BEGIN");
  for (const [name, email, password] of [
    ["Demo Patient", "demo@sweety.example", "SweetyDemo123!"],
    ["Second Patient", "second@sweety.example", "SecondDemo123!"],
  ]) {
    const hash = await bcrypt.hash(password, 12);
    await client.query(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [name, email, hash],
    );
    const {
      rows: [user],
    } = await client.query(
      "SELECT id,password_hash FROM users WHERE email=$1",
      [email],
    );
    if (!(await bcrypt.compare(password, user.password_hash)))
      throw Error("Demo email already in use");
    const day = new Date(today());
    const start = new Date(day);
    start.setUTCDate(1);
    start.setUTCMonth(start.getUTCMonth() - 1);
    for (let i = 0; day >= start; i++, day.setUTCDate(day.getUTCDate() - 1)) {
      if (i === 10 || i === 17) continue;
      for (const [j, slot] of Object.keys(slots).entries()) {
        if ((i % 4 === 0 && j === 3) || (i % 5 === 3 && j === 1)) continue;
        const value =
          [92, 134, 121, 115][j] +
          Math.round(13 * Math.sin(i * 1.5 + j * 0.3) + 7 * Math.cos(i * 0.5)) +
          (name === "Demo Patient" ? 0 : 16);
        await client.query(
          "INSERT INTO readings(user_id,reading_date,time_slot,glucose_value) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
          [user.id, day.toISOString().slice(0, 10), slot, value],
        );
      }
    }
  }
  await client.query("COMMIT");
} finally {
  client.release(true);
  await pool.end();
}
