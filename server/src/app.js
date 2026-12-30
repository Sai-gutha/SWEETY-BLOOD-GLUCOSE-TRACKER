import { reports } from "./reports.js";
import { readings } from "./readings.js";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pool } from "./db.js";
import { auth, protect } from "./auth.js";
import { send, fail } from "./utils.js";

export const app = express();
const origin = new URL(process.env.CLIENT_URL).origin;
app.use(helmet(), cors({ origin, credentials: true }), cookieParser());
app.use(
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("Origin") !== origin
    )
      fail(403, "Invalid request origin.");
    next();
  },
  express.json({ limit: "12kb" }),
);
app.get("/api/health", async (req, res) => {
  await pool.query("SELECT 1");
  send(res, { status: "ok" });
});
app.use("/api/auth", auth);
app.use("/api", protect);
app.use("/api/reports", reports);
app.use("/api/readings", readings);
app.use(() => fail(404, "Not found."));
// Express requires all four arguments for error handlers.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.publicMessage
    ? error.status
    : error.status >= 400 && error.status < 500
      ? 400
      : 500;
  res.status(status).json({
    success: false,
    message:
      error.publicMessage ||
      (status === 400 ? "Invalid request." : "Unexpected server error."),
  });
});
