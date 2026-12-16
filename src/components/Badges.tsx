"use client";

import {
  AlertOctagon,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  Flame,
  Layers,
  Minus,
  Star,
} from "lucide-react";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type PriorityValue,
  type TaskStatusValue,
} from "@/lib/constants";

export function Avatar({
  name,
  color,
  size = "md",
}: {
  name: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const sizeClass =
    size === "xs"
      ? "h-5 w-5 text-[10px]"
      : size === "sm"
      ? "h-7 w-7 text-xs"
      : size === "lg"
      ? "h-11 w-11 text-sm"
      : "h-8 w-8 text-xs";

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-[var(--bg-surface)] select-none`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
      title={name}
    >
      {initials || "?"}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: PriorityValue }) {
  const styles: Record<
    PriorityValue,
    { bg: string; text: string; border: string; Icon: typeof Flame }
  > = {
    URGENT: {
      bg: "bg-red-500/12 dark:bg-red-500/20",
      text: "text-red-700 dark:text-red-300",
      border: "border-red-500/30",
      Icon: AlertOctagon,
    },
    HIGH: {
      bg: "bg-amber-500/12 dark:bg-amber-500/20",
      text: "text-amber-800 dark:text-amber-300",
      border: "border-amber-500/30",
      Icon: ArrowUp,
    },
    MEDIUM: {
      bg: "bg-sky-500/12 dark:bg-sky-500/20",
      text: "text-sky-800 dark:text-sky-300",
      border: "border-sky-500/30",
      Icon: Minus,
    },
    LOW: {
      bg: "bg-slate-500/12 dark:bg-slate-400/15",
      text: "text-slate-700 dark:text-slate-300",
      border: "border-slate-500/25",
      Icon: ArrowDown,
    },
  };

  const { bg, text, border, Icon } = styles[priority];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${bg} ${text} ${border}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatusValue }) {
  const styles: Record<
    TaskStatusValue,
    { bg: string; text: string; border: string; Icon: typeof Circle }
  > = {
    BACKLOG: {
      bg: "bg-slate-500/10",
      text: "text-slate-700 dark:text-slate-300",
      border: "border-slate-500/25",
      Icon: Layers,
    },
    TODO: {
      bg: "bg-indigo-500/10",
      text: "text-indigo-700 dark:text-indigo-300",
      border: "border-indigo-500/25",
      Icon: Circle,
    },
    IN_PROGRESS: {
      bg: "bg-amber-500/12",
      text: "text-amber-800 dark:text-amber-300",
      border: "border-amber-500/30",
      Icon: Clock,
    },
    IN_REVIEW: {
      bg: "bg-purple-500/12",
      text: "text-purple-700 dark:text-purple-300",
      border: "border-purple-500/30",
      Icon: Eye,
    },
    DONE: {
      bg: "bg-emerald-500/12",
      text: "text-emerald-800 dark:text-emerald-300",
      border: "border-emerald-500/30",
      Icon: CheckCircle2,
    },
  };

  const { bg, text, border, Icon } = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${bg} ${text} ${border}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

export function StarRatingDisplay({
  score,
  size = "sm",
  showValue = true,
}: {
  score: number;
  size?: "sm" | "md";
  showValue?: boolean;
}) {
  const iconClass = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const rounded = Math.round(score);

  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`Rated ${score} out of 5 stars`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`${iconClass} ${
              n <= rounded
                ? "fill-amber-400 text-amber-500"
                : "text-[var(--border-strong)]"
            }`}
          />
        ))}
      </span>
      {showValue && (
        <span className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
          {score.toFixed(1)}
        </span>
      )}
    </span>
  );
}

export function StarRatingInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <fieldset className="flex items-center justify-between gap-3 py-1">
      <legend className="sr-only">{label}</legend>
      <span className="text-sm font-medium text-[var(--text-secondary)]">
        {label}
      </span>
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n <= value;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => onChange(n)}
              className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-md p-1 transition hover:bg-[var(--bg-surface-muted)]"
            >
              <Star
                className={`h-5 w-5 transition ${
                  active
                    ? "fill-amber-400 text-amber-500"
                    : "text-[var(--border-strong)]"
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
        <span className="ml-1.5 w-6 text-right text-xs font-semibold tabular-nums text-[var(--text-muted)]">
          {value}/5
        </span>
      </div>
    </fieldset>
  );
}
