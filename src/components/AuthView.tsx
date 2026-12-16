"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Kanban } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

type AuthMode = "login" | "register";

const DEMO_ACCOUNTS = [
  {
    label: "PM & Developer Web (Admin)",
    name: "Lemi Gobena",
    email: "lemi@safar.app",
    pass: "lemi123",
    role: "ADMIN" as const,
  },
  {
    label: "Web Lead · Station Operator",
    name: "Olit Oljira",
    email: "olit@safar.app",
    pass: "olit123",
    role: "MEMBER" as const,
  },
  {
    label: "Quality & Docs · Station Manager",
    name: "Bekalu Addisu",
    email: "bekalu@safar.app",
    pass: "bekalu123",
    role: "MEMBER" as const,
  },
  {
    label: "Back End Lead · Regional Manager",
    name: "Hire Bikila",
    email: "hire@safar.app",
    pass: "hire123",
    role: "MEMBER" as const,
  },
  {
    label: "Test & Security · Federal Manager",
    name: "Abel Tezare",
    email: "abel@safar.app",
    pass: "abel123",
    role: "MEMBER" as const,
  },
  {
    label: "Mobile Lead · Passenger Mobile",
    name: "Misganaw Habtamu",
    email: "misganaw@safar.app",
    pass: "misganaw123",
    role: "MEMBER" as const,
  },
  {
    label: "Req & Analysis · Driver Mobile",
    name: "Fita Alemayehu",
    email: "fita@safar.app",
    pass: "fita123",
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
    <div className="min-h-dvh flex flex-col bg-[var(--bg-app)]">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--brand)] text-white">
            <Kanban className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
            FlowBoard
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Centered Workspace Gate */}
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[25rem] space-y-6">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xs space-y-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                {mode === "login"
                  ? "Log in to continue"
                  : "Create member account"}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {mode === "login"
                  ? "Sign in to view your assigned tasks and sprint analytics."
                  : "New members view assigned tasks and track delivery metrics."}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="auth-name"
                      className="text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Full name <span className="text-red-600">*</span>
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
                      placeholder="Samira Patel"
                      className="fb-input px-3 py-2 text-sm"
                    />
                    <span className="fb-error-msg">
                      Enter your full name (at least 2 characters).
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="auth-title"
                      className="text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Role / Title
                    </label>
                    <input
                      id="auth-title"
                      name="jobTitle"
                      type="text"
                      autoComplete="organization-title"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="QA Engineer"
                      className="fb-input px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="auth-email"
                  className="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Email <span className="text-red-600">*</span>
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="fb-input px-3 py-2 text-sm"
                />
                <span className="fb-error-msg">
                  Enter a valid email address.
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="auth-password"
                  className="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "register" ? 6 : undefined}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "register" ? "At least 6 characters" : ""
                    }
                    className="fb-input w-full py-2 pl-3 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <span className="fb-error-msg">
                  Password must be at least 6 characters.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-hover)] disabled:opacity-60"
              >
                {submitting
                  ? mode === "login"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "login"
                  ? "Sign in"
                  : "Create account"}
              </button>
            </form>

            <div className="border-t border-[var(--border-subtle)] pt-3.5 text-center text-xs text-[var(--text-muted)]">
              {mode === "login" ? (
                <>
                  Need a member account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                    }}
                    className="font-semibold text-[var(--brand)] hover:underline"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                    }}
                    className="font-semibold text-[var(--brand)] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Compact Demo Switcher */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Quick sign-in (demo accounts)
            </p>
            <div className="divide-y divide-[var(--border-subtle)]">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin(acc.email, acc.pass)}
                  className="flex w-full items-center justify-between gap-2 py-2 px-1 text-left transition hover:bg-[var(--bg-surface-muted)] rounded"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {acc.name}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">
                      {acc.label}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
