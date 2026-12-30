import { useState, useEffect } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Activity,
  TrendingUp,
  TrendingDown,
  ListChecks,
} from "lucide-react";
import { api } from "../api";
import { slots, dateError } from "../../../shared/validation";

export function useData(paths, version) {
  const key = JSON.stringify([paths, version]);
  const [state, set] = useState({});
  useEffect(() => {
    let active = true;
    const [urls] = JSON.parse(key);
    Promise.all(urls.map((url) => api(url)))
      .then((data) => {
        if (active) set({ key, data });
      })
      .catch((e) => {
        if (active) set({ key, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [key]);
  if (state.key !== key) return { fallback: <p role="status">Loading…</p> };
  if (state.error)
    return {
      fallback: (
        <p role="alert">
          {state.error} <button onClick={() => location.reload()}>Retry</button>
        </p>
      ),
    };
  return state;
}
export const format = (
  date,
  options = { day: "numeric", month: "short", year: "numeric" },
) =>
  new Date(date).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
export function shift(day, n) {
  const d = new Date(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function DateSelector({ date, setDate, today }) {
  return (
    <div className="picker">
      <button
        className="icon"
        aria-label="Previous day"
        disabled={date === "0001-01-01"}
        onClick={() => setDate(shift(date, -1))}
      >
        <ChevronLeft />
      </button>
      <div>
        <CalendarDays />
        {format(date)}
        <input
          type="date"
          aria-label="Selected date"
          max={today}
          value={date}
          onChange={(e) => {
            if (!dateError(e.target.value, today)) setDate(e.target.value);
          }}
        />
      </div>
      <button
        className="icon"
        aria-label="Next day"
        disabled={date >= today}
        onClick={() => setDate(shift(date, 1))}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
export function Add({ open, date, timeSlot }) {
  return (
    <button
      className="primary"
      onClick={() => open({ reading: { date, timeSlot } })}
    >
      <Plus />
      Add Reading
    </button>
  );
}
export function Actions({ reading, open }) {
  return (
    <div className="flex justify-end">
      <button
        className="icon"
        aria-label={"Edit " + slots[reading.timeSlot]}
        onClick={() => open({ reading })}
      >
        <Pencil />
      </button>
      <button
        className="icon trash"
        aria-label={"Delete " + slots[reading.timeSlot]}
        onClick={() => open({ reading, remove: true })}
      >
        <Trash2 />
      </button>
    </div>
  );
}
export function Table({ items, open }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Time slot</th>
          <th>Glucose</th>
          {open && <th>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {items.map((r) => (
          <tr key={r.id}>
            <td>{format(r.date)}</td>
            <td>{slots[r.timeSlot]}</td>
            <td>
              <b>{r.value}</b> mg/dL
            </td>
            {open && (
              <td>
                <Actions reading={r} open={open} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function Stats({ report, dashboard = false }) {
  const stats = [
    ["Average glucose", report.average?.toFixed(1), Activity, "green"],
    ["Highest glucose", report.highest, TrendingUp, "orange"],
    ["Lowest glucose", report.lowest, TrendingDown, "blue"],
    ["Readings recorded", report.count, ListChecks, "purple"],
  ];
  return (
    <div className="four">
      {stats.map(([label, value, Icon, color], i) => (
        <div className={"stat " + (dashboard ? "panel" : "")} key={label}>
          <span className={"tile " + color}>
            <Icon />
          </span>
          <div>
            <p>{label}</p>
            <strong>{value ?? "—"}</strong>{" "}
            <small>{i < 3 ? "mg/dL" : dashboard ? "/ 4" : ""}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
