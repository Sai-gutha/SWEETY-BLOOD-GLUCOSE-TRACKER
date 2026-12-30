import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { slots, readingError } from "../../../shared/validation";
import { api } from "../api";
export default function ReadingDialog({
  reading,
  today,
  remove,
  close,
  saved,
}) {
  const ref = useRef(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const editing = !!reading.id;
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const message = !remove && readingError(data, today);
    if (message) return setError(message);
    setBusy(true);
    try {
      await api(
        "/readings" + (editing ? "/" + reading.id : ""),
        remove ? "DELETE" : editing ? "PUT" : "POST",
        remove ? undefined : data,
      );
      saved(
        remove
          ? "Reading deleted successfully."
          : editing
            ? "Reading updated successfully."
            : "Reading saved successfully.",
        data.date,
      );
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form noValidate onSubmit={submit} className="grid gap-5">
        <div className="row">
          <h2 id="dialog-title">
            {remove
              ? "Delete reading"
              : editing
                ? "Edit Reading"
                : "Add Reading"}
          </h2>
          <button
            className="icon"
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {remove ? (
          <p>Delete this reading? This action cannot be undone.</p>
        ) : (
          <>
            <div>
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                required
                name="date"
                max={today}
                defaultValue={reading.date}
              />
            </div>
            <div>
              <label htmlFor="slot">Time slot</label>
              <select id="slot" name="timeSlot" defaultValue={reading.timeSlot}>
                {Object.entries(slots).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="value">Glucose value (mg/dL)</label>
              <input
                required
                id="value"
                name="value"
                inputMode="numeric"
                defaultValue={reading.value}
                placeholder="Enter a whole number"
              />
              <small>40–600 mg/dL</small>
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            disabled={busy}
            className="secondary"
            onClick={close}
          >
            Cancel
          </button>
          <button className={remove ? "danger" : "primary"} disabled={busy}>
            {busy ? "Please wait…" : remove ? "Delete Reading" : "Save Reading"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
