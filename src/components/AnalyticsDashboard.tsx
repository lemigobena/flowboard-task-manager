"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Star,
  Target,
  TrendingUp,
} from "lucide-react";
import type { AnalyticsResponse } from "@/types/flowboard";
import { PriorityBadge, StarRatingDisplay, StatusBadge } from "./Badges";

interface AnalyticsDashboardProps {
  isAdmin: boolean;
  onSelectTaskId: (taskId: string) => void;
  refreshSignal: number;
}

const STATUS_COLORS: Record<string, string> = {
  BACKLOG: "#94a3b8",
  TODO: "#6366f1",
  IN_PROGRESS: "#f59e0b",
  IN_REVIEW: "#a855f7",
  DONE: "#10b981",
};

export function AnalyticsDashboard({
  isAdmin,
  onSelectTaskId,
  refreshSignal,
}: AnalyticsDashboardProps) {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<"personal" | "team">(
    isAdmin ? "team" : "personal"
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/analytics");
        if (res.ok && active) {
          const json: AnalyticsResponse = await res.json();
          setData(json);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [refreshSignal]);

  if (loading && !data) {
    return (
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
        Loading task analytics...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
        Unable to load analytics.
      </div>
    );
  }

  const p = data.personal;
  const activeStats =
    scope === "team" && data.team ? data.team : data.personal;
  const maxVelocity = Math.max(
    1,
    ...activeStats.weeklyVelocity.map((w) => w.storyPoints)
  );
  const maxStatusCount = Math.max(
    1,
    ...activeStats.statusBreakdown.map((s) => s.count)
  );

  return (
    <div className="space-y-6">
      {/* Header + Admin Scope Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {scope === "team" && isAdmin
              ? "Workspace Delivery Analytics"
              : "My Task Analytics & Performance"}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {scope === "team" && isAdmin
              ? "Live sprint throughput, bottlenecks, and quality ratings across the entire team."
              : "Real-time analysis of your assigned tasks, delivery velocity, deadlines, and Admin ratings."}
          </p>
        </div>

        {isAdmin && data.team && (
          <div
            className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0.5"
            role="group"
            aria-label="Analytics scope"
          >
            <button
              type="button"
              onClick={() => setScope("team")}
              aria-pressed={scope === "team"}
              className={`rounded px-3 py-1 text-xs font-medium transition ${
                scope === "team"
                  ? "bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Team Overview
            </button>
            <button
              type="button"
              onClick={() => setScope("personal")}
              aria-pressed={scope === "personal"}
              className={`rounded px-3 py-1 text-xs font-medium transition ${
                scope === "personal"
                  ? "bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              My Assigned Tasks
            </button>
          </div>
        )}
      </div>

      {/* KPI Summary Cards */}
      <section
        aria-label="Key performance metrics"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Completion Rate
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {activeStats.completionRate}%
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {activeStats.completedTasks} / {activeStats.totalTasks} tasks
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${activeStats.completionRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Story Points Delivered
            </span>
            <TrendingUp className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {activeStats.completedPoints}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              of {activeStats.totalPoints} total pts
            </span>
          </div>
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            {activeStats.totalPoints > 0
              ? `${Math.round(
                  (activeStats.completedPoints / activeStats.totalPoints) * 100
                )}% of assigned workload completed`
              : "No story points assigned yet"}
          </p>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {scope === "team" && isAdmin
                ? "Overdue Risk"
                : "On-Time Delivery"}
            </span>
            {scope === "team" && isAdmin ? (
              <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            ) : (
              <Target className="h-4 w-4 text-sky-500" aria-hidden="true" />
            )}
          </div>
          {scope === "team" && isAdmin && data.team ? (
            <>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {data.team.overdueTasks}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  open past due date
                </span>
              </div>
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                {data.team.overdueTasks === 0
                  ? "All active tasks are on schedule."
                  : "Review overdue tasks in Board or List view."}
              </p>
            </>
          ) : (
            <>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                  {p.onTimeRate}%
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {p.overdueCount} overdue
                </span>
              </div>
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                {p.inProgressTasks} active tasks currently in flight
              </p>
            </>
          )}
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {scope === "team" && isAdmin
                ? "Avg Team Rating"
                : "My Admin Rating"}
            </span>
            <Award className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {scope === "team" && isAdmin && data.team
                ? data.team.avgTeamRating !== null
                  ? data.team.avgTeamRating.toFixed(1)
                  : "—"
                : p.ratings.avgScore !== null
                ? p.ratings.avgScore.toFixed(1)
                : "—"}
            </span>
            <span className="text-xs text-[var(--text-muted)]">/ 5.0</span>
          </div>
          <div className="mt-2.5">
            {scope === "team" && isAdmin && data.team?.avgTeamRating ? (
              <StarRatingDisplay
                score={data.team.avgTeamRating}
                showValue={false}
              />
            ) : p.ratings.avgScore ? (
              <StarRatingDisplay score={p.ratings.avgScore} showValue={false} />
            ) : (
              <span className="text-xs text-[var(--text-muted)]">
                No ratings recorded yet
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Sprint / Phase Progress Breakdown */}
      {activeStats.projectBreakdown.length > 0 && (
        <section
          aria-label="Sprint and phase completion"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Sprint &amp; Phase Completion
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Figma UI/UX, Frontend &amp; Cross-Check, and Backend API sprint progress
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {activeStats.projectBreakdown.map((proj) => {
              const pct =
                proj.total > 0 ? Math.round((proj.done / proj.total) * 100) : 0;
              return (
                <div
                  key={proj.id}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: proj.color }}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {proj.key}
                      </span>
                      <span className="truncate">{proj.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct === 100 ? "#10b981" : proj.color,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
                    <span>
                      {proj.done} of {proj.total} tasks done
                    </span>
                    <span>{proj.total - proj.done} remaining</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Charts Row: 6-Week Velocity + Status Breakdown */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Weekly Velocity SVG Bar Chart */}
        <section className="lg:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                6-Week Delivery Velocity
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Completed story points and task count per week
              </p>
            </div>
            <Flame className="h-4 w-4 text-indigo-500" aria-hidden="true" />
          </div>

          <figure>
            <svg
              role="img"
              aria-label="Weekly velocity bar chart showing story points completed over the past 6 weeks"
              viewBox="0 0 540 210"
              className="w-full h-auto overflow-visible"
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                const y = 165 - frac * 130;
                const val = Math.round(maxVelocity * frac);
                return (
                  <g key={idx}>
                    <line
                      x1="40"
                      y1={y}
                      x2="520"
                      y2={y}
                      stroke="currentColor"
                      className="text-[var(--border-subtle)]"
                      strokeDasharray={idx === 0 ? undefined : "3 4"}
                    />
                    <text
                      x="32"
                      y={y + 4}
                      textAnchor="end"
                      className="fill-[var(--text-muted)] text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Bars */}
              {activeStats.weeklyVelocity.map((week, idx) => {
                const barW = 46;
                const gap = (470 - barW * 6) / 5;
                const x = 48 + idx * (barW + gap);
                const barH = Math.max(
                  week.storyPoints > 0 ? 8 : 3,
                  (week.storyPoints / maxVelocity) * 130
                );
                const y = 165 - barH;

                return (
                  <g key={week.label}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={8}
                      fill={week.storyPoints > 0 ? "var(--brand)" : "var(--border-subtle)"}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      className="fill-[var(--text-primary)] text-[11px] font-semibold"
                    >
                      {week.storyPoints}p
                    </text>
                    <text
                      x={x + barW / 2}
                      y={184}
                      textAnchor="middle"
                      className="fill-[var(--text-secondary)] text-[11px]"
                    >
                      {week.label}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={199}
                      textAnchor="middle"
                      className="fill-[var(--text-muted)] text-[10px]"
                    >
                      {week.completedTasks} task{week.completedTasks === 1 ? "" : "s"}
                    </text>
                  </g>
                );
              })}
            </svg>
            <figcaption className="sr-only">
              Weekly story points:{" "}
              {activeStats.weeklyVelocity
                .map(
                  (w) =>
                    `${w.label}: ${w.storyPoints} points (${w.completedTasks} tasks)`
                )
                .join(", ")}
            </figcaption>
          </figure>
        </section>

        {/* Status Distribution */}
        <section className="lg:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Workflow Breakdown
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Tasks distributed across board columns
              </p>
            </div>
            <Layers className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          </div>

          <div className="space-y-3.5">
            {activeStats.statusBreakdown.map((item) => {
              const pct =
                activeStats.totalTasks > 0
                  ? Math.round((item.count / activeStats.totalTasks) * 100)
                  : 0;
              const barPct = Math.round((item.count / maxStatusCount) * 100);
              return (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <StatusBadge status={item.status} />
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {item.count}{" "}
                      <span className="font-normal text-[var(--text-muted)]">
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: STATUS_COLORS[item.status],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Priority + Projects + Deadlines */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Priority Breakdown & Subtasks */}
        <section className="lg:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Priority &amp; Checklist Execution
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Completion ratio across urgency levels
            </p>
          </div>

          <div className="space-y-3">
            {activeStats.priorityBreakdown.map((item) => {
              const ratio =
                item.count > 0
                  ? Math.round((item.doneCount / item.count) * 100)
                  : 0;
              return (
                <div
                  key={item.priority}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5"
                >
                  <PriorityBadge priority={item.priority} />
                  <div className="flex items-center gap-3 text-xs">
                    <span className="tabular-nums text-[var(--text-secondary)]">
                      {item.doneCount}/{item.count} done
                    </span>
                    <span className="w-10 text-right font-semibold tabular-nums text-[var(--text-primary)]">
                      {ratio}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Personal Project & Subtasks summary */}
          {p.projectBreakdown.length > 0 && (
            <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <span>My Tasks by Project</span>
                <span>
                  Subtasks: {p.completedSubtasks}/{p.totalSubtasks}
                </span>
              </div>
              {p.projectBreakdown.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: proj.color }}
                      aria-hidden="true"
                    />
                    {proj.key} &middot; {proj.name}
                  </span>
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    {proj.done}/{proj.total} done
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Deadlines & Focus Queue */}
        <section className="lg:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                My Deadlines &amp; Focus Queue
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Overdue items and tasks due within the next 7 days
              </p>
            </div>
            <CalendarClock className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          </div>

          {p.overdueTasks.length === 0 && p.upcomingTasks.length === 0 ? (
            <div className="rounded-md border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
              You have no overdue or imminent tasks right now. Great pace!
            </div>
          ) : (
            <div className="space-y-2">
              {p.overdueTasks.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTaskId(t.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left transition hover:bg-red-500/15"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold text-red-700 dark:text-red-300">
                        {t.issueKey}
                      </span>
                      <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        Overdue
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-[var(--text-primary)]">
                      {t.title}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <PriorityBadge priority={t.priority} />
                    {t.dueDate && (
                      <p className="mt-1 text-[11px] font-medium text-red-700 dark:text-red-300">
                        Due{" "}
                        {new Date(t.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    )}
                  </div>
                </button>
              ))}

              {p.upcomingTasks.slice(0, 8).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTaskId(t.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5 text-left transition hover:border-[var(--brand)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Clock
                        className="h-3.5 w-3.5 shrink-0 text-amber-500"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
                        {t.issueKey}
                      </span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-[var(--text-primary)]">
                      {t.title}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <PriorityBadge priority={t.priority} />
                    {t.dueDate && (
                      <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                        Due{" "}
                        {new Date(t.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    )}
                  </div>
                </button>
              ))}
              {p.upcomingTasks.length > 8 && (
                <p className="pt-1 text-center text-xs text-[var(--text-muted)]">
                  Showing next 8 of {p.upcomingTasks.length} tasks scheduled over the next 7 days.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Received Admin Ratings & Feedback */}
      {!isAdmin && (
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Admin Performance Ratings &amp; Reviews
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Evaluations submitted by your Workspace Admin
              </p>
            </div>
            {p.ratings.avgScore !== null && (
              <div className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-4 py-2">
                <div className="text-xs">
                  <span className="text-[var(--text-muted)]">Quality: </span>
                  <strong className="text-[var(--text-primary)]">
                    {p.ratings.avgQuality}
                  </strong>
                </div>
                <div className="text-xs">
                  <span className="text-[var(--text-muted)]">Timeliness: </span>
                  <strong className="text-[var(--text-primary)]">
                    {p.ratings.avgTimeliness}
                  </strong>
                </div>
                <div className="text-xs">
                  <span className="text-[var(--text-muted)]">Comm: </span>
                  <strong className="text-[var(--text-primary)]">
                    {p.ratings.avgCommunication}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {p.ratings.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
              No performance ratings have been submitted for you yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {p.ratings.items.map((r) => (
                <article
                  key={r.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-soft-text)]">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {r.period}
                    </span>
                    <StarRatingDisplay score={r.score} size="md" />
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                    &ldquo;{r.feedback}&rdquo;
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                    <span>
                      Quality {r.qualityScore}/5 &middot; Timeliness{" "}
                      {r.timelinessScore}/5 &middot; Comm {r.communicationScore}/5
                    </span>
                    <span>
                      By {r.ratedBy.name} &middot;{" "}
                      {new Date(r.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
