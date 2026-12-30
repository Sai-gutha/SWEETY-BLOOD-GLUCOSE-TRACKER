import { Router } from "express";
import { pool } from "./db.js";
import { fields, slotOrder } from "./readings.js";
import { dateError } from "../../shared/validation.js";
import { today, send, fail } from "./utils.js";
export const reports = Router();
reports.get("/:period", async (req, res) => {
  const { date } = req.query;
  const error = dateError(date, today());
  if (error) fail(400, error);
  const { period } = req.params;
  const month = "date_trunc('month',$2::date::timestamp)::date";
  const ranges = new Map([
    ["daily", ["$2::date", "$2::date"]],
    ["month-to-date", [month, "$2::date"]],
    ["monthly", [`(${month} - interval '1 month')::date`, `${month}-1`]],
    ["trend", [month, `(${month} + interval '1 month')::date-1`]],
  ]);
  if (!ranges.has(period)) fail(404, "Report not found.");
  const [start, end] = ranges.get(period);
  const where = `FROM readings WHERE user_id=$1 AND reading_date BETWEEN ${start} AND ${end}`;
  const args = [req.user.id, date];
  if (period === "trend") {
    const { rows } = await pool.query(
      `SELECT reading_date AS date, round(avg(glucose_value),1)::float AS average ${where} GROUP BY reading_date ORDER BY reading_date`,
      args,
    );
    return send(res, rows);
  }
  const list =
    period === "daily"
      ? `,coalesce(json_agg(r ORDER BY ${slotOrder.replace("time_slot", '"timeSlot"')}),'[]') AS readings`
      : "";
  const { rows } = await pool.query(
    `SELECT ${start} AS "startDate", ${end} AS "endDate", min(value) AS lowest,max(value) AS highest,round(avg(value),1)::float AS average,count(*)::int AS count ${list}
 FROM (SELECT ${fields} ${where}) r`,
    args,
  );
  send(res, rows[0]);
});
