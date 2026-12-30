import { Link } from "react-router-dom";
import {
  Sunrise,
  Coffee,
  Sun,
  Moon,
  Plus,
  ArrowRight,
  Droplet,
} from "lucide-react";
import { slots } from "../../../shared/validation";
import {
  Actions,
  Add,
  DateSelector,
  Stats,
  Table,
  useData,
  format,
} from "../components/Common";
import Chart from "../components/Chart";

export function Welcome(props) {
  return (
    <section className="panel empty">
      <Droplet />
      <h2>Welcome to Sweety!</h2>{" "}
      <p>Add your first glucose reading to start tracking.</p>
      <Add {...props} />
    </section>
  );
}
export default function Dashboard(props) {
  const { date, today, name, version, open } = props;
  const { data, fallback } = useData(
    [
      "/reports/daily?date=" + date,
      "/reports/trend?date=" + date,
      "/readings?limit=5",
    ],
    version,
  );
  const [day, trend, recent] = data ?? [];
  const available = Object.keys(slots).find(
    (key) => !day?.readings.some((r) => r.timeSlot === key),
  );
  return (
    <>
      <div className="row heading">
        <div>
          <h1>Hello, {name}</h1>
          <p className="muted mt-1">Here’s your glucose overview.</p>
        </div>
        <div className="tools">
          <DateSelector {...props} />
          {!!recent?.total && <Add {...props} timeSlot={available} />}
        </div>
      </div>
      {fallback ??
        (!recent.total ? (
          <Welcome {...props} />
        ) : (
          <>
            <Stats report={day} dashboard />
            <section>
              <h2 className="mb-4">
                {date === today
                  ? "Today’s readings"
                  : "Readings for " + format(date)}
              </h2>
              <div className="four">
                {Object.entries(slots).map(([key, label], i) => {
                  const reading = day.readings.find((r) => r.timeSlot === key);
                  const Icon = [Sunrise, Coffee, Sun, Moon][i];
                  return (
                    <article className="panel slot" key={key}>
                      <h3 className="flex items-center gap-2">
                        <Icon
                          className={["dawn", "coffee", "noon", "night"][i]}
                        />
                        {label}
                      </h3>
                      {reading ? (
                        <>
                          <p>
                            <strong>{reading.value}</strong>{" "}
                            <small>mg/dL</small>
                          </p>
                          <div className="row">
                            <span className="pill">Recorded</span>
                            <Actions reading={reading} open={open} />
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="muted">No reading recorded</p>
                          <button
                            className="dashed"
                            onClick={() =>
                              open({ reading: { date, timeSlot: key } })
                            }
                          >
                            <Plus />
                            Add
                          </button>
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
            <Chart data={trend} date={date} />
            <section className="panel">
              <div className="row pad">
                <h2>Recent readings</h2>
                <Link className="btn" to="/readings">
                  View All Readings <ArrowRight />
                </Link>
              </div>
              <Table items={recent.items} open={open} />
            </section>
          </>
        ))}
    </>
  );
}
