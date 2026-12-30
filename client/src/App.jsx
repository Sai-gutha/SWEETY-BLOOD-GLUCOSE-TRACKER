import { useState, useEffect, lazy, Suspense } from "react";
import { NavLink, Routes, Route, Navigate } from "react-router-dom";
import {
  LayoutDashboard,
  NotebookText,
  ChartNoAxesCombined,
  LogOut,
} from "lucide-react";
import { Brand } from "./components/Brand";
import { api } from "./api";
import Account from "./pages/Account";

import History from "./pages/History";

import ReadingDialog from "./components/ReadingDialog";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Reports = lazy(() => import("./pages/Reports"));
export default function App() {
  const [session, setSession] = useState(),
    [error, setError] = useState("");
  async function refresh() {
    setSession(await api("/auth/session"));
    setError("");
  }
  useEffect(() => {
    const expired = () => setSession({ user: null });
    window.addEventListener("expired", expired);
    refresh().catch((e) => setError(e.message));
    return () => window.removeEventListener("expired", expired);
  }, []);
  useEffect(() => {
    if (!session?.user) return;
    const timer = setInterval(() => {
      api("/auth/session")
        .then((next) =>
          setSession((current) =>
            current?.user?.id === session.user.id ? next : current,
          ),
        )
        .catch(() => {});
    }, 60000);
    return () => clearInterval(timer);
  }, [session?.user?.id]);
  if (!session)
    return (
      <main className="p-8">
        {error ? (
          <button onClick={() => location.reload()}>{error} Retry</button>
        ) : (
          "Loading…"
        )}
      </main>
    );
  if (!session.user)
    return (
      <Routes>
        <Route path="/register" element={<Account key="register" register />} />
        <Route
          path="/login"
          element={<Account key="login" onLogin={refresh} />}
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  return (
    <Workspace
      key={session.user.id}
      {...session}
      logout={async () => {
        await api("/auth/logout", "POST");
        setSession({ user: null });
      }}
    />
  );
}
function Workspace({ user, today, zone, logout }) {
  const [date, setDate] = useState(today),
    [dialog, open] = useState(null),
    [version, update] = useState(0),
    [notice, notify] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => notify(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  const props = { today, date, setDate, version, open };
  return (
    <>
      <header>
        <div className="wrap bar">
          <Brand />
          <nav>
            {[
              ["/", LayoutDashboard, "Dashboard"],
              ["/readings", NotebookText, "My Readings"],
              ["/reports", ChartNoAxesCombined, "Reports"],
            ].map(([path, Icon, label]) => (
              <NavLink key={path} to={path}>
                <Icon />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="profile flex items-center gap-3">
            <span className="avatar">
              {user.name
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word[0])
                .join("")
                .toUpperCase()}
            </span>
            <strong className="truncate max-w-40">{user.name}</strong>
            <button
              className="icon"
              aria-label="Logout"
              title="Logout"
              onClick={() => logout().catch((e) => notify(e.message))}
            >
              <LogOut />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap content">
        <Suspense fallback={<p role="status">Loading…</p>}>
          <Routes>
            <Route
              path="/"
              element={<Dashboard {...props} name={user.name.split(" ")[0]} />}
            />
            <Route path="/readings" element={<History {...props} />} />
            <Route path="/reports" element={<Reports {...props} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <footer>Glucose in mg/dL · Calendar time zone: {zone}</footer>
      </main>
      {dialog && (
        <ReadingDialog
          {...dialog}
          today={today}
          close={() => open(null)}
          saved={(message, day) => {
            if (day) setDate(day);
            open(null);
            update((v) => v + 1);
            notify(message);
          }}
        />
      )}
      {notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </>
  );
}
