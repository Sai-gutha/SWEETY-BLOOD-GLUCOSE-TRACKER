import {
  DateSelector,
  Stats,
  Table,
  useData,
  format,
} from "../components/Common";
import Chart from "../components/Chart";
export function ReportCard({ report, title }) {
  return (
    <section className="panel report">
      <div className="row pad">
        <h2>{title}</h2>
        <p className="muted">
          {format(report.startDate)}
          {report.endDate !== report.startDate &&
            " – " + format(report.endDate)}
        </p>
      </div>
      <Stats report={report} />
      {!report.count ? (
        <p className="pad muted">No readings found for this period.</p>
      ) : (
        report.readings && <Table items={report.readings} />
      )}
    </section>
  );
}
export default function Reports(props) {
  const { data, fallback } = useData(
    ["daily", "month-to-date", "monthly", "trend"].map(
      (period) => "/reports/" + period + "?date=" + props.date,
    ),
    props.version,
  );
  return (
    <>
      <div className="row heading">
        <h1>Reports</h1>
        <DateSelector {...props} />
      </div>
      {fallback ?? (
        <>
          {" "}
          {["Daily report", "Month to date", "Previous month"].map(
            (title, i) => (
              <ReportCard key={title} title={title} report={data[i]} />
            ),
          )}
          <Chart data={data[3]} date={props.date} />
        </>
      )}
    </>
  );
}
