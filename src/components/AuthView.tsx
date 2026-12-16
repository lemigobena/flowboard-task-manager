"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CheckSquare,
  Eye,
  EyeOff,
  Kanban,
  Lock,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

type AuthMode = "login" | "register";

const DEMO_ACCOUNTS = [
  {
    label: "Admin (Sole Task Author & Rater)",
    name: "Lemi Gobena",
    email: "admin@flowboard.app",
    pass: "Admin@1234",
    role: "ADMIN" as const,
  },
  {
    label: "Frontend Engineer",
    name: "Alex Rivera",
    email: "alex@flowboard.app",
    pass: "Member@1234",
    role: "MEMBER" as const,
  },
  {
    label: "Backend Engineer",
    name: "Maya Chen",
    email: "maya@flowboard.app",
    pass: "Member@1234",
    role: "MEMBER" as const,
  },
  {
    label: "Product Designer",
    name: "Jordan Okafor",
    email: "jordan@flowboard.app",
    pass: "Member@1234",
    role: "MEMBER" as const,
  },
];

export function AuthView() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, jobTitle };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        setSubmitting(false);
        return;
      }

      router.refresh();
      setSubmitting(false);
    } catch {
      setError("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  async function quickLogin(demoEmail: string, demoPassword: string) {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Quick sign-in failed.");
        setSubmitting(false);
        return;
      }
      router.refresh();
      setSubmitting(false);
    } catch {
      setError("Network error while signing in.");
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-12 bg-[var(--bg-app)]">
      {/* Left Hero Panel */}
      <section className="lg:col-span-6 flex flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-8 sm:p-12 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Kanban className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-xl font-bold tracking-tight">FlowBoard</span>
          </div>
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/25">
            Neon Postgres + Next.js
          </span>
        </div>

        <div className="my-12 max-w-xl space-y-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            Focused execution, single-author clarity, and real performance insight.
          </h1>
          <p className="text-indigo-100 text-base leading-relaxed">
            Built with the speed of Trello and the precision of Jira. A single
            workspace Admin authors and assigns every task, team members track
            only what belongs to them, and live dashboards reveal delivery
            velocity alongside Admin performance ratings.
          </p>

          <ul className="grid sm:grid-cols-2 gap-4 pt-2">
            <li className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Lock className="h-4 w-4 text-indigo-200" aria-hidden="true" />
                Single Task Author
              </div>
              <p className="mt-1 text-xs text-indigo-100/90 leading-relaxed">
                Only the Admin can create, edit, and assign tasks—preventing
                backlog sprawl.
              </p>
            </li>
            <li className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <CheckSquare
                  className="h-4 w-4 text-indigo-200"
                  aria-hidden="true"
                />
                Personal Kanban &amp; List
              </div>
              <p className="mt-1 text-xs text-indigo-100/90 leading-relaxed">
                Log in to view your assigned tasks across Backlog, To Do,
                In Progress, Review, and Done.
              </p>
            </li>
            <li className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <BarChart3
                  className="h-4 w-4 text-indigo-200"
                  aria-hidden="true"
                />
                Task Analytics Dashboard
              </div>
              <p className="mt-1 text-xs text-indigo-100/90 leading-relaxed">
                Analyze your completion rate, on-time delivery, priority spread,
                and 6-week velocity.
              </p>
            </li>
            <li className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Star className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Admin Member Ratings
              </div>
              <p className="mt-1 text-xs text-indigo-100/90 leading-relaxed">
                Admin evaluates quality, timeliness, and communication with
                structured sprint reviews.
              </p>
            </li>
          </ul>
        </div>

        <p className="text-xs text-indigo-200/80">
          Workspace security: HTTP-only JWT sessions, scrypt password hashing,
          and server-enforced RBAC.
        </p>
      </section>

      {/* Right Auth Form Panel */}
      <main className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12">
        <div className="flex justify-end">
          <ThemeToggle />
        </div>

        <div className="mx-auto w-full max-w-md space-y-6 my-8">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {mode === "login" ? "Sign in to FlowBoard" : "Join as a Team Member"}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {mode === "login"
                ? "Access your assigned tasks, personal analytics, and ratings."
                : "Create a member account to view tasks assigned to you by the Admin."}
            </p>
          </div>

          {/* Mode Tabs */}
          <div
            className="grid grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                mode === "register"
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign Up (Member)
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="auth-name"
                    className="text-sm font-medium text-[var(--text-primary)]"
                  >
                    Full name <span aria-hidden="true" className="text-red-600">*</span>
                  </label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Samira Patel"
                    className="fb-input px-3.5 py-2.5"
                  />
                  <span className="fb-error-msg">
                    Error: Enter your full name (at least 2 characters).
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="auth-title"
                    className="text-sm font-medium text-[var(--text-primary)]"
                  >
                    Role / Job title
                  </label>
                  <input
                    id="auth-title"
                    name="jobTitle"
                    type="text"
                    autoComplete="organization-title"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. QA Engineer"
                    className="fb-input px-3.5 py-2.5"
                  />
                </div>
              </>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-email"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                Email address <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              <span id="auth-email-hint" className="text-xs text-[var(--text-muted)]">
                Format: name@company.com
              </span>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                aria-describedby="auth-email-hint"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@flowboard.app"
                className="fb-input px-3.5 py-2.5"
              />
              <span className="fb-error-msg">
                Error: Enter an email address in the format you@example.com.
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-password"
                className="text-sm font-medium text-[var(--text-primary)]"
              >
                Password <span aria-hidden="true" className="text-red-600">*</span>
              </label>
              {mode === "register" && (
                <span
                  id="auth-pass-hint"
                  className="text-xs text-[var(--text-muted)]"
                >
                  Minimum 8 characters.
                </span>
              )}
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "register" ? 8 : undefined}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  aria-describedby={
                    mode === "register" ? "auth-pass-hint" : undefined
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="fb-input w-full py-2.5 pl-3.5 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <span className="fb-error-msg">
                Error: Password must be at least 8 characters.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--brand)] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--brand-hover)] disabled:opacity-60"
            >
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                ? "Sign In"
                : "Create Member Account"}
            </button>
          </form>

          {/* One-click Demo Accounts */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Instant Demo Accounts
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                Click to sign in
              </span>
            </div>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin(acc.email, acc.pass)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-left transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                      {acc.role === "ADMIN" ? (
                        <ShieldCheck
                          className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <UserCheck
                          className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{acc.name}</span>
                    </div>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {acc.label} &middot; {acc.email}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      acc.role === "ADMIN"
                        ? "bg-indigo-600 text-white"
                        : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                    }`}
                  >
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-[var(--text-muted)]">
          FlowBoard &copy; 2026 &middot; Task &amp; Performance Platform
        </div>
      </main>
    </div>
  );
}
