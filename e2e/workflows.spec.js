import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
const password = "SampleDiary123!";
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first();
const click = (p, name) => button(p, name).click();
const label = (p, name) => p.getByLabel(name, { exact: true });
const average = (p) => p.locator(".stat strong").first();
async function shot(p, name, target) {
  if (process.env.SCREENSHOTS !== "1") return;
  await p.mouse.move(0, 0);
  await p.evaluate(() => document.fonts.ready);
  await p.locator(".toast").waitFor({ state: "hidden" });
  const path = "screenshots/" + name + ".png";
  if (target) await target.screenshot({ path });
  else
    await p.screenshot({
      path,
      fullPage: !(await p.getByRole("dialog").isVisible()),
    });
}
async function login(p, email, pass = password) {
  await expect(p.getByText("Welcome back")).toBeVisible();
  await label(p, "Email address").fill(email);
  await label(p, "Password").fill(pass);
  await click(p, "Sign in");
  await expect(p.locator(".heading h1")).toContainText("Hello,");
}
async function register(p) {
  const email = randomUUID() + "@sweety.example";
  await p.getByRole("link", { name: "Create account" }).click();
  await label(p, "Full name").fill("Alex Morgan");
  await label(p, "Email address").fill(email);
  await label(p, "Password").fill(password);
  await label(p, "Confirm password").fill(password);
  await click(p, "Create account");
  await expect(p.getByText(/Account created/)).toBeVisible();
  await login(p, email);
  await expect(p.getByText("Welcome to Sweety!")).toBeVisible();
}
async function save(p, value) {
  await label(p, "Glucose value (mg/dL)").fill(String(value));
  await click(p, "Save Reading");
  await expect(p.getByRole("dialog")).toHaveCount(0);
}
async function add(p, value) {
  await click(p, "Add Reading");
  await save(p, value);
  await expect(p.locator(".slot strong").last()).toHaveText(String(value));
}
async function fit(p, width, height) {
  await p.setViewportSize({ width, height });
  await expect
    .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(width);
}
let problems;
test.beforeEach(async ({ page: p }) => {
  problems = [];
  p.on("pageerror", (e) => problems.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("409 (Conflict)"))
      problems.push(m.text());
  });
  p.on("requestfailed", (r) => {
    if (!r.failure()?.errorText.includes("ABORTED")) problems.push(r.url());
  });
  p.on("response", (r) => {
    if (r.status() >= 400 && r.status() !== 409)
      problems.push(r.url() + " " + r.status());
  });
  await p.goto("/login");
});
test.afterEach(() => {
  expect(problems).toEqual([]);
});
test("new diary, persistence, full day, edits, deletion, date reports and account isolation", async ({
  page: p,
}) => {
  await register(p);
  await shot(p, "12-empty-state");
  await add(p, 100);
  await expect(average(p)).toHaveText("100.0");
  await p.reload();
  await expect(average(p)).toHaveText("100.0");
  for (const value of [120, 140, 160]) await add(p, value);
  await expect(average(p)).toHaveText("130.0");
  await click(p, "Add Reading");
  await label(p, "Glucose value (mg/dL)").fill("121");
  await click(p, "Save Reading");
  await expect(p.getByRole("alert")).toHaveText(
    "You can add only 4 readings per day.",
  );
  await click(p, "Cancel");
  await click(p, "Edit After lunch");
  await save(p, 180);
  await expect(average(p)).toHaveText("140.0");
  await click(p, "Delete After dinner");
  await click(p, "Delete Reading");
  await expect(average(p)).toHaveText("133.3");
  await add(p, 160);
  await click(p, "Previous day");
  await expect(average(p)).toHaveText("—");
  await label(p, "Selected date").fill("2024-02-29");
  await add(p, 95);
  await label(p, "Selected date").fill("2024-03-01");
  await add(p, 123);
  await click(p, "Next day");
  await expect(average(p)).toHaveText("—");
  await p.getByText("Reports", { exact: true }).first().click();
  await expect(p.locator(".report")).toHaveCount(3);
  await expect(p.locator(".report").nth(1)).toContainText("123.0");
  await expect(p.locator(".report").nth(2)).toContainText("95.0");
  await click(p, "Previous day");
  await expect(p.locator(".report").first()).toContainText("Morning (fasting)");
  await click(p, "Logout");
  await register(p);
  await p.getByText("My Readings").click();
  await expect(p.getByText("No readings found.")).toBeVisible();
  await click(p, "Logout");
});
test("demo trend, navigation, history, responsive layouts and screenshots", async ({
  page: p,
}) => {
  await expect(label(p, "Email address")).toBeVisible();
  await shot(p, "01-login");
  await p.getByRole("link", { name: "Create account" }).click();
  await expect(label(p, "Full name")).toBeVisible();
  await shot(p, "02-register");
  await p.getByRole("link", { name: "Sign in" }).click();
  await login(p, "demo@sweety.example", "SweetyDemo123!");
  await expect(p.locator(".slot")).toHaveCount(4);
  await expect(p.locator(".recharts-area-dot").first()).toBeVisible();
  await shot(p, "03-dashboard");
  await shot(p, "10-glucose-chart", p.locator(".chart"));
  await p.locator(".recharts-area-dot").first().hover({ force: true });
  await expect(p.locator(".recharts-tooltip-wrapper")).toContainText(
    /\d+\.\d mg\/dL/,
  );
  await p.mouse.move(0, 0);
  const selected = await label(p, "Selected date").inputValue();
  await click(p, "Add Reading");
  await shot(p, "04-add-reading");
  await label(p, "Glucose value (mg/dL)").fill("601");
  await click(p, "Save Reading");
  await expect(p.getByRole("alert")).toContainText("between 40 and 600");
  await shot(p, "05-validation-error");
  await click(p, "Cancel");
  await click(p, "Edit Morning (fasting)");
  await shot(p, "07-edit-reading");
  await click(p, "Cancel");
  await click(p, "Previous day");
  await expect(p.locator(".slot strong")).toHaveCount(4);
  await click(p, "Next day");
  await expect(p.locator(".slot strong")).toHaveCount(3);
  await fit(p, 768, 1024);
  await fit(p, 390, 844);
  await shot(p, "11-mobile-dashboard");
  await fit(p, 320, 700);
  await p.getByText("My Readings").click();
  await expect(p.locator("tbody tr")).toHaveCount(12);
  await fit(p, 390, 844);
  await fit(p, 1440, 1000);
  await shot(p, "06-reading-history");
  await click(p, "Next");
  await expect(p.getByText(/Page 2 of/)).toBeVisible();
  await click(p, "Previous");
  await label(p, "Time slot").selectOption("after_lunch");
  await expect(p.locator("tbody tr").first()).toContainText("After lunch");
  await label(p, "Sort by date").selectOption("asc");
  await click(p, "Clear filters");
  await label(p, "From date").fill(selected);
  await label(p, "To date").fill(selected);
  await expect(p.locator("tbody tr")).toHaveCount(3);
  await click(p, "Clear filters");
  await expect(p.locator("tbody tr")).toHaveCount(12);
  await p.getByRole("link", { name: "Reports" }).click();
  await expect(p.locator(".report")).toHaveCount(3);
  await shot(p, "08-daily-report", p.locator(".report").first());
  await shot(p, "09-monthly-report");
  await fit(p, 390, 844);
  await click(p, "Logout");
  await expect(p.getByText("Welcome back")).toBeVisible();
});
