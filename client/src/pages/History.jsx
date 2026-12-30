import { useState, useEffect } from "react";
import { slots } from "../../../shared/validation";
import { Table, Add, useData } from "../components/Common";
const initial = { from: "", to: "", timeSlot: "", sort: "desc" };
export default function History(props) {
  const [filters, set] = useState(initial),
    [page, setPage] = useState(1);
  const query = new URLSearchParams({ limit: 12, page });
  for (const [name, value] of Object.entries(filters))
    if (value) query.set(name, value);
  const { data, fallback } = useData(["/readings?" + query], props.version);
  const result = data?.[0];
  useEffect(() => {
    if (result && page > 1 && page > result.totalPages)
      setPage(Math.max(result.totalPages, 1));
  }, [page, result]);
  function field(name) {
    return {
      id: name,
      value: filters[name],
      onChange: (e) => {
        set({ ...filters, [name]: e.target.value });
        setPage(1);
      },
    };
  }
  return (
    <>
      <div className="row heading">
        <h1>My Readings</h1>
        <Add {...props} />
      </div>
      <section className="panel pad filters">
        <div>
          <label htmlFor="from">From date</label>
          <input
            type="date"
            {...field("from")}
            max={filters.to || props.today}
          />
        </div>
        <div>
          <label htmlFor="to">To date</label>
          <input
            type="date"
            {...field("to")}
            min={filters.from}
            max={props.today}
          />
        </div>
        <div>
          <label htmlFor="timeSlot">Time slot</label>
          <select {...field("timeSlot")}>
            <option value="">All slots</option>
            {Object.entries(slots).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sort">Sort by date</label>
          <select {...field("sort")}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
        <button
          onClick={() => {
            set(initial);
            setPage(1);
          }}
        >
          Clear filters
        </button>
      </section>
      {fallback ?? (
        <section className="panel">
          <h2 className="pad">
            {result.total} {result.total === 1 ? "reading" : "readings"}
          </h2>
          {result.total ? (
            <>
              <Table items={result.items} open={props.open} />
              <div className="row pad">
                <button
                  className="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {result.totalPages}
                </span>
                <button
                  className="secondary"
                  disabled={page >= result.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            </>
          ) : (
            <p className="pad muted">No readings found.</p>
          )}
        </section>
      )}
    </>
  );
}
