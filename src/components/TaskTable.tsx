"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Paperclip,
} from "lucide-react";
import { TASK_STATUSES, type TaskStatusValue } from "@/lib/constants";
import type { TaskItem } from "@/types/flowboard";
import { Avatar, PriorityBadge, StatusBadge } from "./Badges";

interface TaskTableProps {
  tasks: TaskItem[];
  isAdmin: boolean;
  onSelectTask: (task: TaskItem) => void;
  onMoveTask: (taskId: string, newStatus: TaskStatusValue) => Promise<void>;
}

type SortKey =
  | "issueKey"
  | "title"
  | "status"
  | "priority"
  | "storyPoints"
  | "dueDate"
  | "assignee";

const PRIORITY_WEIGHT: Record<string, number> = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const STATUS_WEIGHT: Record<string, number> = {
  BACKLOG: 1,
  TODO: 2,
  IN_PROGRESS: 3,
  IN_REVIEW: 4,
  DONE: 5,
};

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

function SortHeader({
  colKey,
  label,
  sortKey,
  sortDir,
  onSort,
}: {
  colKey: SortKey;
  label: string;
  sortKey: SortKey;
  sortDir: "ascending" | "descending";
  onSort: (key: SortKey, label: string) => void;
}) {
  const isSorted = sortKey === colKey;
  return (
    <th
      scope="col"
      aria-sort={isSorted ? sortDir : undefined}
      className="whitespace-nowrap border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-0 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
    >
      <button
        type="button"
        onClick={() => onSort(colKey, label)}
        className="flex min-h-10 w-full items-center gap-1.5 px-3.5 py-2.5 text-left transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
      >
        <span>{label}</span>
        <span aria-hidden="true" className="text-[var(--text-muted)]">
          {!isSorted ? (
            <ArrowUpDown className="h-3.5 w-3.5 opacity-55" />
          ) : sortDir === "ascending" ? (
            <ArrowUp className="h-3.5 w-3.5 text-[var(--brand)]" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 text-[var(--brand)]" />
          )}
        </span>
      </button>
    </th>
  );
}

export function TaskTable({
  tasks,
  isAdmin,
  onSelectTask,
  onMoveTask,
}: TaskTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("priority");
  const [sortDir, setSortDir] = useState<"ascending" | "descending">(
    "descending"
  );
  const [statusMessage, setStatusMessage] = useState("");
  const now = new Date();

  function handleSort(key: SortKey, label: string) {
    const nextDir =
      sortKey === key && sortDir === "ascending" ? "descending" : "ascending";
    setSortKey(key);
    setSortDir(nextDir);
    setStatusMessage(`Sorted by ${label}, ${nextDir}, ${tasks.length} tasks`);
  }

  const sortedTasks = useMemo(() => {
    const factor = sortDir === "ascending" ? 1 : -1;
    return [...tasks].sort((a, b) => {
      switch (sortKey) {
        case "issueKey":
          return factor * collator.compare(a.issueKey, b.issueKey);
        case "title":
          return factor * collator.compare(a.title, b.title);
        case "status":
          return (
            factor *
            ((STATUS_WEIGHT[a.status] ?? 0) - (STATUS_WEIGHT[b.status] ?? 0))
          );
        case "priority":
          return (
            factor *
            ((PRIORITY_WEIGHT[a.priority] ?? 0) -
              (PRIORITY_WEIGHT[b.priority] ?? 0))
          );
        case "storyPoints":
          return factor * (a.storyPoints - b.storyPoints);
        case "dueDate": {
          const da = a.dueDate
            ? new Date(a.dueDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          const db = b.dueDate
            ? new Date(b.dueDate).getTime()
            : Number.MAX_SAFE_INTEGER;
          return factor * (da - db);
        }
        case "assignee":
          return factor * collator.compare(a.assignee.name, b.assignee.name);
        default:
          return 0;
      }
    });
  }, [tasks, sortKey, sortDir]);

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xs overflow-hidden">
      <div role="status" aria-live="polite" className="visually-hidden">
        {statusMessage}
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="task-table-caption"
        className="overflow-x-auto max-h-[70vh]"
      >
        <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
          <caption id="task-table-caption" className="visually-hidden">
            {isAdmin
              ? "All workspace tasks across team members"
              : "Tasks assigned to you"}
          </caption>
          <thead className="sticky top-0 z-10">
            <tr>
              <SortHeader
                colKey="issueKey"
                label="Key"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
              <SortHeader
                colKey="title"
                label="Task"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
              <SortHeader
                colKey="status"
                label="Status"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
              <SortHeader
                colKey="priority"
                label="Priority"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
              <SortHeader
                colKey="storyPoints"
                label="Points"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
              <SortHeader
                colKey="dueDate"
                label="Due Date"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
              <SortHeader
                colKey="assignee"
                label="Assignee"
                sortKey={sortKey}
                sortDir={sortDir}
                onSort={handleSort}
              />
            </tr>
          </thead>
          <tbody>
            {sortedTasks.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-6 py-12 text-center text-sm text-[var(--text-muted)]"
                >
                  No tasks match your current filters.
                </td>
              </tr>
            ) : (
              sortedTasks.map((task) => {
                const isOverdue =
                  task.status !== "DONE" &&
                  task.dueDate !== null &&
                  new Date(task.dueDate) < now;

                return (
                  <tr
                    key={task.id}
                    className="group transition hover:bg-[var(--bg-surface-muted)]/60"
                  >
                    <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-3.5 py-3 font-mono text-xs font-semibold text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: task.project.color }}
                          aria-hidden="true"
                        />
                        {task.issueKey}
                      </span>
                    </td>
                    <td className="border-b border-[var(--border-subtle)] px-3.5 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className="text-left font-medium text-[var(--text-primary)] hover:text-[var(--brand)] hover:underline"
                        >
                          {task.title}
                        </button>
                        {(task._count?.attachments ?? 0) > 0 && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded-md bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]"
                            title="Attached files"
                          >
                            <Paperclip className="h-3 w-3" aria-hidden="true" />
                            {task._count?.attachments}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-3.5 py-3">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={task.status} />
                        <label
                          htmlFor={`table-status-${task.id}`}
                          className="sr-only"
                        >
                          Change status for {task.issueKey}
                        </label>
                        <select
                          id={`table-status-${task.id}`}
                          value={task.status}
                          onChange={(e) =>
                            onMoveTask(
                              task.id,
                              e.target.value as TaskStatusValue
                            )
                          }
                          className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1.5 py-1 text-xs text-[var(--text-secondary)]"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-3.5 py-3">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-3.5 py-3 font-mono text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                      {task.storyPoints} pts
                    </td>
                    <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-3.5 py-3 text-xs">
                      {task.dueDate ? (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            isOverdue
                              ? "text-red-600 dark:text-red-400"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {isOverdue && (
                            <AlertTriangle
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          )}
                          <time dateTime={task.dueDate}>
                            {new Date(task.dueDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </time>
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-3.5 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={task.assignee.name}
                          color={task.assignee.avatarColor}
                          size="xs"
                        />
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {task.assignee.name}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
