// @vitest-environment jsdom
import { vi, it, expect, afterEach, beforeAll } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import ReadingDialog from "./components/ReadingDialog";
import { ReportCard } from "./pages/Reports";
import { Welcome } from "./pages/Dashboard";
import { api } from "./api";
vi.mock("./api", () => ({ api: vi.fn() }));
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const date = "2024-06-05";
const close = vi.fn(),
  saved = vi.fn();
function form(props = {}) {
  render(
    <ReadingDialog
      today={date}
      reading={{ date }}
      close={close}
      saved={saved}
      {...props}
    />,
  );
}
function submit(value) {
  fireEvent.change(screen.getByLabelText(/Glucose value/), {
    target: { value },
  });
  fireEvent.click(screen.getByText("Save Reading"));
}
it("opens the form with the selected day and all four slots", () => {
  form();
  expect(screen.getByRole("dialog")).toHaveAccessibleName("Add Reading");
  expect(screen.getByLabelText("Date")).toHaveValue(date);
  expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
    "Morning (fasting)",
    "After breakfast",
    "After lunch",
    "After dinner",
  ]);
});
it.each([
  ["", "Please enter a glucose value."],
  ["112.5", "Please enter a whole number."],
  ["39", "Value must be between 40 and 600 mg/dL."],
  ["601", "Value must be between 40 and 600 mg/dL."],
])("explains invalid entry %s", (value, message) => {
  form();
  submit(value);
  expect(screen.getByRole("alert")).toHaveTextContent(message);
  expect(api).not.toHaveBeenCalled();
});
it("blocks a future date", () => {
  form();
  fireEvent.change(screen.getByLabelText("Date"), {
    target: { value: "2024-06-06" },
  });
  submit("123");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Date cannot be in the future.",
  );
});
it("saves once and displays success", async () => {
  form();
  submit("120");
  expect(screen.getByRole("button", { name: /wait/ })).toBeDisabled();
  await waitFor(() =>
    expect(saved).toHaveBeenCalledWith("Reading saved successfully.", date),
  );
  expect(api).toHaveBeenCalledWith("/readings", "POST", {
    date,
    value: "120",
    timeSlot: "morning_fasting",
  });
});
it("shows a duplicate slot response", async () => {
  const message = "You already have an After lunch reading for this date.";
  api.mockRejectedValueOnce(Error(message));
  form({ reading: { timeSlot: "after_lunch", date } });
  submit("121");
  expect(await screen.findByRole("alert")).toHaveTextContent(message);
});
const reading = { id: 8, date, value: 150, timeSlot: "after_dinner" };
it("prefills edits", () => {
  form({ reading });
  expect(screen.getByLabelText("Time slot")).toHaveDisplayValue("After dinner");
  expect(screen.getByLabelText(/Glucose value/)).toHaveValue("150");
});
it("cancels without saving", () => {
  form();
  fireEvent.click(screen.getByText("Cancel"));
  expect(close).toHaveBeenCalled();
  expect(api).not.toHaveBeenCalled();
});
it("requires confirmation before deletion", async () => {
  form({ reading, remove: true });
  expect(screen.getByText(/cannot be undone/)).toBeVisible();
  expect(api).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Delete Reading"));
  await waitFor(() => expect(saved).toHaveBeenCalled());
  expect(api).toHaveBeenCalledWith("/readings/8", "DELETE", undefined);
});
it("welcomes an empty account", () => {
  const open = vi.fn();
  render(<Welcome date={date} open={open} />);
  expect(screen.getByText("Welcome to Sweety!")).toBeVisible();
  fireEvent.click(screen.getByText("Add Reading"));
  expect(open).toHaveBeenCalled();
});
it("shows one decimal and daily slots", () => {
  render(
    <ReportCard
      title="Daily report"
      report={{
        startDate: date,
        endDate: date,
        average: 150,
        highest: 150,
        lowest: 150,
        count: 1,
        readings: [reading],
      }}
    />,
  );
  expect(screen.getByText("150.0")).toBeVisible();
  expect(screen.getByText("After dinner")).toBeVisible();
});
it("shows missing measurements as dashes", () => {
  render(
    <ReportCard
      title="Previous month"
      report={{ startDate: date, endDate: date, count: 0 }}
    />,
  );
  expect(screen.getAllByText("—")).toHaveLength(3);
  expect(screen.getByText("No readings found for this period.")).toBeVisible();
});
