import { Router } from "express";
import { pool } from "./db.js";
import { dateError, readingError, slots } from "../../shared/validation.js";
import { send, fail, today } from "./utils.js";

export const readings = Router();
export const fields =
  'id, reading_date AS date, time_slot AS "timeSlot", glucose_value AS value';
export const slotOrder =
  "array_position(ARRAY['morning_fasting','after_breakfast','after_lunch','after_dinner'],time_slot)";
function positive(value, max = 2147483647) {
  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    Number(value) > max
  )
    fail(400, "Invalid id or pagination.");
  return Number(value);
}
readings.get("/", async (req, res) => {
  const { date, from = date, to = date, timeSlot, sort = "desc" } = req.query;
  const page = positive(req.query.page ?? "1"),
    limit = positive(req.query.limit ?? "20", 100);
  for (const day of [from, to, date])
    if (day !== undefined && dateError(day, today()))
      fail(400, dateError(day, today()));
  if (
    from > to ||
    !["asc", "desc"].includes(sort) ||
    (timeSlot !== undefined &&
      (typeof timeSlot !== "string" || !Object.hasOwn(slots, timeSlot)))
  )
    fail(400, "Invalid filters or sort order.");
  const where =
    "WHERE user_id=$1 AND ($2::date IS NULL OR reading_date >= $2) AND ($3::date IS NULL OR reading_date <= $3) AND ($4::text IS NULL OR time_slot=$4)";
  const args = [req.user.id, from, to, timeSlot];
  const {
    rows: [{ total }],
  } = await pool.query(
    `SELECT count(*)::int AS total FROM readings ${where}`,
    args,
  );
  const direction = sort === "asc" ? "ASC" : "DESC";
  const { rows } = await pool.query(
    `SELECT ${fields} FROM readings ${where} ORDER BY reading_date ${direction}, ${slotOrder} LIMIT $5 OFFSET $6`,
    [...args, limit, (page - 1) * limit],
  );
  send(res, {
    items: rows,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});
const missing = () => fail(404, "Reading not found.");
readings.param("id", async (req, res, next, id) => {
  const { rows } = await pool.query(
    `SELECT ${fields} FROM readings WHERE id=$1 AND user_id=$2`,
    [positive(id), req.user.id],
  );
  if (!rows.length) missing();
  req.reading = rows[0];
  next();
});
readings.get("/:id", (req, res) => send(res, req.reading));
readings.delete("/:id", async (req, res) => {
  const result = await pool.query(
    "DELETE FROM readings WHERE user_id=$1 AND id=$2",
    [req.user.id, req.reading.id],
  );
  if (!result.rowCount) missing();
  send(res, null);
});
async function save(req, res) {
  const error = readingError(req.body ?? {}, today());
  if (error) fail(400, error);
  const { date, timeSlot, value } = req.body;
  const args = [req.user.id, date, timeSlot, Number(value)];
  const sql = req.reading
    ? "UPDATE readings SET reading_date=$2,time_slot=$3,glucose_value=$4,updated_at=now() WHERE user_id=$1 AND id=$5"
    : "INSERT INTO readings(user_id,reading_date,time_slot,glucose_value) VALUES($1,$2,$3,$4)";
  if (req.reading) args.push(req.reading.id);
  try {
    const { rows } = await pool.query(`${sql} RETURNING ${fields}`, args);
    if (!rows.length) missing();
    send(res, rows[0], req.reading ? 200 : 201);
  } catch (error) {
    // The unique index arbitrates concurrent requests. Count only to explain a conflict.
    if (error.code !== "23505") throw error;
    const { rowCount } = await pool.query(
      "SELECT id FROM readings WHERE user_id=$1 AND reading_date=$2 AND id IS DISTINCT FROM $3",
      [req.user.id, date, req.reading?.id],
    );
    if (rowCount === 4) fail(409, "You can add only 4 readings per day.");
    fail(
      409,
      `You already have ${timeSlot === "morning_fasting" ? "a" : "an"} ${slots[timeSlot]} reading for this date.`,
    );
  }
}
readings.post("/", save);
readings.put("/:id", save);
