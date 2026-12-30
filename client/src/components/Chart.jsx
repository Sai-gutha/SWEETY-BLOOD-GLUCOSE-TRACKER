import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { format } from "./Common";
export default function Chart({ data, date }) {
  const month = format(date, { month: "long", year: "numeric" });
  const length = new Date(
    Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0),
  ).getUTCDate();
  const points = Array.from({ length }, (_, i) => {
    const day = date.slice(0, 8) + String(i + 1).padStart(2, "0");
    return {
      day: i + 1,
      date: day,
      average: data.find((r) => r.date === day)?.average ?? null,
    };
  });
  return (
    <section className="panel pad chart">
      <div className="row">
        <h2>Glucose trend</h2>
        <span className="muted">{month}</span>
      </div>
      <p className="legend">Daily average (mg/dL)</p>
      {!data.length ? (
        <p className="muted">No readings found for this period.</p>
      ) : (
        <ResponsiveContainer
          width="100%"
          height={235}
          initialDimension={{ width: 300, height: 235 }}
        >
          <AreaChart
            data={points}
            margin={{ top: 12, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="mint" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3ab790" stopOpacity={0.24} />
                <stop offset="100%" stopColor="#3ab790" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="4 4"
              stroke="#dce6e6"
            />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              minTickGap={15}
            />
            <YAxis
              domain={["auto", "auto"]}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              labelFormatter={(day) => format(points[day - 1].date)}
              formatter={(v) => [
                Number(v).toFixed(1) + " mg/dL",
                "Daily average",
              ]}
            />
            <Area
              type="linear"
              dataKey="average"
              isAnimationActive={false}
              stroke="#147d64"
              strokeWidth={2.5}
              fill="url(#mint)"
              dot={{ r: 3.5, strokeWidth: 2, fill: "white" }}
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </section>
  );
}
