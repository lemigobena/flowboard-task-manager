"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type ThemeChoice = "system" | "light" | "dark";

const THEME_EVENT = "flowboard-theme-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getSnapshot(): ThemeChoice {
  try {
    const saved = localStorage.getItem("flowboard-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage failures
  }
  return "system";
}

function getServerSnapshot(): ThemeChoice {
  return "system";
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function applyTheme(next: ThemeChoice) {
    const root = document.documentElement;
    if (next === "system") {
      root.removeAttribute("data-theme");
      try {
        localStorage.removeItem("flowboard-theme");
      } catch {
        // Ignore
      }
    } else {
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem("flowboard-theme", next);
      } catch {
        // Ignore
      }
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  const options: { id: ThemeChoice; label: string; Icon: typeof Sun }[] = [
    { id: "light", label: "Light", Icon: Sun },
    { id: "dark", label: "Dark", Icon: Moon },
    { id: "system", label: "System", Icon: Monitor },
  ];

  return (
    <div
      className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5"
      role="group"
      aria-label="Color theme"
    >
      {options.map(({ id, label, Icon }) => {
        const active = theme === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => applyTheme(id)}
            aria-pressed={active}
            title={`${label} theme`}
            className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition ${
              active
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
