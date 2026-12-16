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
      ? "h-6 w-6 text-[11px]"
      : size === "lg"
      ? "h-10 w-10 text-sm"
      : "h-7 w-7 text-xs";

  return (
    <span
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white select-none`}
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
    { text: string; Icon: typeof Flame }
  > = {
    URGENT: {
      text: "text-red-600 dark:text-red-400",
      Icon: AlertOctagon,
    },
    HIGH: {
      text: "text-amber-600 dark:text-amber-400",
      Icon: ArrowUp,
    },
    MEDIUM: {
      text: "text-sky-600 dark:text-sky-400",
      Icon: Minus,
    },
    LOW: {
      text: "text-[var(--text-muted)]",
      Icon: ArrowDown,
    },
  };

  const { text, Icon } = styles[priority];

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{PRIORITY_LABELS[priority]}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatusValue }) {
  const styles: Record<
    TaskStatusValue,
    { bg: string; text: string; Icon: typeof Circle }
  > = {
    BACKLOG: {
      bg: "bg-[var(--bg-surface-muted)]",
      text: "text-[var(--text-secondary)]",
      Icon: Layers,
    },
    TODO: {
      bg: "bg-blue-500/10",
      text: "text-blue-700 dark:text-blue-300",
      Icon: Circle,
    },
    IN_PROGRESS: {
      bg: "bg-amber-500/12",
      text: "text-amber-800 dark:text-amber-300",
      Icon: Clock,
    },
    IN_REVIEW: {
      bg: "bg-violet-500/12",
      text: "text-violet-700 dark:text-violet-300",
      Icon: Eye,
    },
    DONE: {
      bg: "bg-emerald-500/12",
      text: "text-emerald-800 dark:text-emerald-300",
      Icon: CheckCircle2,
    },
  };

  const { bg, text, Icon } = styles[status];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${bg} ${text}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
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
              className="inline-flex min-h-7 min-w-7 items-center justify-center rounded p-1 transition hover:bg-[var(--bg-surface-muted)]"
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
