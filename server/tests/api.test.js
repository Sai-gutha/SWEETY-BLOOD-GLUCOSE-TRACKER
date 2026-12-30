import { beforeAll, afterAll, it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import { app } from "../src/app.js";
import { pool, setup } from "../src/db.js";
import { slots } from "../../shared/validation.js";

if (process.env.NODE_ENV !== "test")
  throw Error("Refusing to run outside test mode");
const origin = process.env.CLIENT_URL;
const agent = () => request.agent(app).set("Origin", origin);
const a = agent(),
  b = agent();
const account = {
  name: "Tester",
  email: randomUUID() + "@example.com",
  password: "sample123",
  confirmPassword: "sample123",
};
const other = { ...account, email: randomUUID() + "@example.com" };
const base = { date: "2024-02-29", timeSlot: "after_lunch", value: 101 };
const add = (changes = {}, client = a) =>
  client.post("/api/readings").send({ ...base, ...changes });
const report = async (period, date = base.date, client = a) =>
  (
    await client
      .get("/api/reports/" + period)
      .query({ date })
      .expect(200)
  ).body.data;
beforeAll(async () => {
  await setup();
  for (const [client, user] of [
    [a, account],
    [b, other],
  ]) {
    const res = await client.post("/api/auth/register").send(user).expect(201);
    expect(res.body.data).toEqual({
      name: user.name,
      email: user.email,
      id: expect.any(Number),
    });
    const login = await client.post("/api/auth/login").send(user).expect(200);
    expect(login.headers["set-cookie"][0]).toMatch(/HttpOnly; SameSite=Strict/);
    expect(login.body.data).toEqual(res.body.data);
  }
}, 15000);
afterAll(async () => {
  await pool.query("DELETE FROM users WHERE email IN ($1,$2)", [
    account.email,
    other.email,
  ]);
  await pool.end();
});
it("hashes passwords", async () => {
  const {
    rows: [user],
  } = await pool.query("SELECT password_hash FROM users WHERE email=$1", [
    account.email,
  ]);
  expect(await bcrypt.compare(account.password, user.password_hash)).toBe(true);
  expect(bcrypt.getRounds(user.password_hash)).toBe(12);
});
it("normalizes duplicates", () =>
  a
    .post("/api/auth/register")
    .send({ ...account, email: " " + account.email.toUpperCase() + " " })
    .expect(409));
it.each([
  { password: "short" },
  { confirmPassword: "wrong" },
  { email: "bad" },
  { name: " " },
])("rejects invalid registration %j", (data) =>
  a
    .post("/api/auth/register")
    .send({ ...account, ...data })
    .expect(400),
);
it("rejects wrong password", () =>
  a
    .post("/api/auth/login")
    .send({ ...account, password: "incorrect" })
    .expect(401));
it("requires trusted origin", () =>
  request(app)
    .post("/api/auth/logout")
    .set("Origin", "https://other.example")
    .expect(403));
it.each(["auth/me", "readings", "reports/daily"])("protects %s", (path) =>
  request(app)
    .get("/api/" + path)
    .expect(401),
);
it("clears session", async () => {
  const c = agent();
  await c.post("/api/auth/login").send(account).expect(200);
  await c.get("/api/auth/me").expect(200);
  await c.post("/api/auth/logout").expect(200);
  await c.get("/api/auth/me").expect(401);
});
it.each([
  undefined,
  null,
  " ",
  "",
  39,
  601,
  0,
  -2,
  40.5,
  "1e2",
  "10.2",
  "abc",
  true,
  [],
])("rejects value %j", async (value) => {
  const res = await add({ value }).expect(400);
  expect(res.body.message).toMatch(
    /whole number|glucose value|between 40 and 600/,
  );
});
it.each([
  { date: "2999-01-01" },
  { date: "2023-02-29" },
  { date: "2024-2-2" },
  { date: null },
  { timeSlot: "brunch" },
  { timeSlot: undefined },
])("rejects %j", (changes) => add(changes).expect(400));
it("arbitrates simultaneous submissions", async () => {
  const results = await Promise.all([add(), add(), add()]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
  expect(results.find((r) => r.status === 409).body.message).toContain(
    "After lunch",
  );
});
it("isolates identical slots across users, reports and all id routes", async () => {
  const {
    body: { data },
  } = await add({ value: 500 }, b).expect(201);
  for (const method of ["get", "put", "delete"])
    await a[method]("/api/readings/" + data.id)
      .send(base)
      .expect(404);
  expect((await report("daily")).average).toBe(101);
  expect((await report("daily", base.date, b)).average).toBe(500);
  expect((await a.get("/api/readings")).body.data.total).toBe(1);
});
it("accepts endpoints, fills four slots, allows self edit and rejects conflicts", async () => {
  const {
    body: { data },
  } = await add({ value: 40, timeSlot: "morning_fasting" }).expect(201);
  await add({ value: 600, timeSlot: "after_dinner" }).expect(201);
  await add({ value: 100, timeSlot: "after_breakfast" }).expect(201);
  expect((await add().expect(409)).body.message).toContain("only 4");
  const path = "/api/readings/" + data.id;
  await a.put(path).send(base).expect(409);
  await a
    .put(path)
    .send({ ...data, value: 99 })
    .expect(200);
  expect((await a.get(path)).body.data.value).toBe(99);
  await a.delete(path).expect(200);
  await a.get(path).expect(404);
  await add({ timeSlot: data.timeSlot, value: 100 }).expect(201);
});
it("daily stats round and list slots chronologically", async () => {
  const day = await report("daily");
  expect(day).toMatchObject({
    count: 4,
    lowest: 100,
    highest: 600,
    average: 225.3,
    startDate: base.date,
    endDate: base.date,
  });
  expect(day.readings.map((r) => r.timeSlot)).toEqual(Object.keys(slots));
});
it("includes both leap month boundaries, weights each reading and excludes later dates", async () => {
  for (const date of [
    "2024-02-01",
    "2024-02-15",
    "2024-03-01",
    "2024-01-31",
    "2023-12-01",
    "2023-12-31",
  ])
    await add({ date, value: 100 }).expect(201);
  expect(await report("month-to-date", "2024-02-15")).toMatchObject({
    average: 100,
    count: 2,
    startDate: "2024-02-01",
    endDate: "2024-02-15",
  });
  const feb = await report("monthly", "2024-03-01");
  expect(feb).toEqual({
    count: 6,
    average: 183.5,
    highest: 600,
    lowest: 100,
    startDate: "2024-02-01",
    endDate: base.date,
  });
  expect(await report("month-to-date")).toEqual(feb);
  expect(await report("monthly", "2024-01-01")).toMatchObject({
    startDate: "2023-12-01",
    endDate: "2023-12-31",
    count: 2,
  });
  expect(await report("trend")).toEqual(
    ["01", "15", "29"].map((d, i) => ({
      date: "2024-02-" + d,
      average: i === 2 ? 225.3 : 100,
    })),
  );
});
it("rejects moving to a full day", async () => {
  const [item] = (await report("daily", "2024-03-01")).readings;
  await a
    .put("/api/readings/" + item.id)
    .send(base)
    .expect(409);
});
it.each([
  ["2023-03-01", "2023-02-28"],
  ["2023-05-01", "2023-04-30"],
])("empty previous month for %s", async (date, endDate) => {
  expect(await report("monthly", date)).toMatchObject({
    count: 0,
    average: null,
    highest: null,
    lowest: null,
    endDate,
  });
});
it("paginates, sorts and filters", async () => {
  const {
    body: { data },
  } = await a.get("/api/readings?page=2&limit=3");
  expect(data).toMatchObject({ total: 10, page: 2, limit: 3, totalPages: 4 });
  expect(data.items).toHaveLength(3);
  expect(data.items[0].timeSlot).toBe("after_lunch");
  const filtered = await a.get(
    "/api/readings?sort=asc&from=2024-02-01&to=2024-02-29&timeSlot=after_lunch",
  );
  expect(filtered.body.data.items.map((r) => r.date)).toEqual([
    "2024-02-01",
    "2024-02-15",
    base.date,
  ]);
});
it.each(["page=-1", "limit=0", "limit=101", "page=1.5", "page=x"])(
  "rejects %s",
  (query) => a.get("/api/readings?" + query).expect(400),
);
it("moves an existing reading to a new day and slot without changing ownership", async () => {
  const item = (await report("daily", "2024-03-01")).readings[0];
  const next = { date: "2024-03-02", timeSlot: "after_dinner", value: 127 };
  const { body } = await a
    .put("/api/readings/" + item.id)
    .send({ ...next, user_id: -1 })
    .expect(200);
  expect(body.data).toEqual({ ...next, id: item.id });
  expect((await report("daily", "2024-03-01")).readings).toEqual([]);
  expect((await report("daily", next.date)).readings).toEqual([body.data]);
});
it("rejects invalid values during edits and preserves the original", async () => {
  const [item] = (await report("daily")).readings;
  await a
    .put("/api/readings/" + item.id)
    .send({ ...item, value: 601 })
    .expect(400);
  expect((await a.get("/api/readings/" + item.id)).body.data).toEqual(item);
});
it("handles malformed JSON without leaking the parser error", async () => {
  const res = await a
    .post("/api/readings")
    .type("json")
    .send('{"bad":')
    .expect(400);
  expect(res.body).toEqual({ success: false, message: "Invalid request." });
});
it("rejects unknown sort orders and reversed dates", async () => {
  await a.get("/api/readings?sort=foo").expect(400);
  await a.get("/api/readings?from=2024-02-02&to=2024-01-01").expect(400);
});
