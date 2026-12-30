import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ArrowRight,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { Brand, Landscape } from "../components/Brand";
import { accountError } from "../../../shared/validation";
import { api } from "../api";

function Field({
  name,
  label,
  type = "text",
  Icon,
  placeholder,
  autoComplete,
}) {
  const [show, set] = useState(false);
  return (
    <div>
      <label htmlFor={name}>{label}</label>
      <div className="field">
        <Icon size={18} />
        <input
          id={name}
          name={name}
          type={show ? "text" : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
        />
        {type === "password" && (
          <button
            type="button"
            className="icon"
            aria-label={(show ? "Hide " : "Show ") + label}
            onClick={() => set(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </div>
  );
}
export default function Account({ register, onLogin }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate(),
    location = useLocation();
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const message = accountError(data, register);
    if (message) return setError(message);
    setBusy(true);
    setError("");
    try {
      if (register) {
        await api("/auth/register", "POST", data);
        navigate("/login", { state: { email: data.email }, replace: true });
      } else {
        await api("/auth/login", "POST", data);
        await onLogin();
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="account">
      <aside>
        <Brand />
        <div className="intro">
          <h2>
            Your glucose diary,
            <br />
            one day at a time.
          </h2>
          <p>Log your readings and see how they change throughout the month.</p>
        </div>
        <Landscape />
      </aside>
      <section>
        <form noValidate onSubmit={submit} className="grid gap-5">
          <div className="mobileBrand">
            <Brand />
          </div>
          <div>
            <h1>{register ? "Create your account" : "Welcome back"}</h1>
            <p className="muted mt-2">
              {register
                ? "Start your personal glucose diary."
                : "Sign in to your Sweety account."}
            </p>
          </div>
          {location.state?.email && !register && !error && (
            <p role="status">Account created. Sign in to continue.</p>
          )}
          {register && (
            <Field
              name="name"
              label="Full name"
              placeholder="Your full name"
              Icon={UserRound}
              autoComplete="name"
            />
          )}
          <Field
            name="email"
            label="Email address"
            type="email"
            placeholder="you@example.com"
            Icon={Mail}
            autoComplete="email"
          />
          <Field
            name="password"
            label="Password"
            type="password"
            placeholder={
              register ? "At least 8 characters" : "Enter your password"
            }
            Icon={LockKeyhole}
            autoComplete={register ? "new-password" : "current-password"}
          />
          {register && (
            <Field
              name="confirmPassword"
              label="Confirm password"
              type="password"
              Icon={LockKeyhole}
              placeholder="Repeat your password"
              autoComplete="new-password"
            />
          )}
          {error && <p role="alert">{error}</p>}
          <button className="primary mt-1" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
            <ArrowRight />
          </button>
          <p className="text-center muted">
            {register ? "Already have an account?" : "New to Sweety?"}{" "}
            <Link to={register ? "/login" : "/register"}>
              {register ? "Sign in" : "Create account"}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
