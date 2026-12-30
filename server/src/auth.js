import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { pool } from "./db.js";
import { accountError } from "../../shared/validation.js";
import { fail, send, today } from "./utils.js";
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32 || secret.startsWith("replace_with"))
  throw Error("Set a random JWT_SECRET of at least 32 characters");
const options = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV === "production",
  path: "/api",
};
export const auth = Router();
const limit = rateLimit({
  windowMs: 900000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again in 15 minutes.",
  },
});
function credentials(req, register = false) {
  const body = req.body ?? {};
  const error = accountError(body, register);
  if (error) fail(400, error);
  return { ...body, email: body.email.trim().toLowerCase() };
}
auth.post("/register", limit, async (req, res) => {
  const { email, name, password } = credentials(req, true);
  const hash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING RETURNING id,name,email",
    [name.trim(), email, hash],
  );
  if (!rows.length) fail(409, "An account with this email already exists.");
  send(res, rows[0], 201);
});
auth.post("/login", limit, async (req, res) => {
  const { email, password } = credentials(req);
  const {
    rows: [user],
  } = await pool.query(
    "SELECT id,name,email,password_hash FROM users WHERE email=$1",
    [email],
  );
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    fail(401, "Incorrect email or password.");
  const token = jwt.sign({ sub: String(user.id) }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
  res.cookie("session", token, {
    ...options,
    expires: new Date(jwt.decode(token).exp * 1000),
  });
  send(res, { id: user.id, email, name: user.name });
});
auth.post("/logout", (req, res) => {
  res.clearCookie("session", options);
  send(res, null);
});
export async function protect(req, res, next) {
  let id;
  try {
    id = jwt.verify(req.cookies.session, secret, { algorithms: ["HS256"] }).sub;
  } catch {
    fail(401, "Please sign in.");
  }
  const { rows } = await pool.query(
    "SELECT id,email,name FROM users WHERE id=$1",
    [id],
  );
  if (!rows.length) fail(401, "Please sign in.");
  req.user = rows[0];
  next();
}
auth.get("/me", protect, (req, res) => send(res, req.user));
auth.get(
  "/session",
  (req, res, next) => (req.cookies.session ? protect(req, res, next) : next()),
  (req, res) =>
    send(res, {
      user: req.user ?? null,
      today: today(),
      zone: process.env.APP_TIMEZONE || "Asia/Kolkata",
    }),
);
