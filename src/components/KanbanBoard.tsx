"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckSquare,
  MessageSquare,
  Paperclip,
  Plus,
} from "lucide-react";
import { TASK_STATUSES, type TaskStatusValue } from "@/lib/constants";
import type { TaskItem } from "@/types/flowboard";
import { Avatar, PriorityBadge } from "./Badges";

interface KanbanBoardProps {
  tasks: TaskItem[];
  isAdmin: boolean;
  onSelectTask: (task: TaskItem) => void;
  onMoveTask: (taskId: string, newStatus: TaskStatusValue) => Promise<void>;
  onCreateInStatus?: (status: TaskStatusValue) => void;
}

const COLUMN_ACCENTS: Record<TaskStatusValue, string> = {
  BACKLOG: "bg-slate-400",
  TODO: "bg-indigo-500",
  IN_PROGRESS: "bg-amber-500",
  IN_REVIEW: "bg-purple-500",
  DONE: "bg-emerald-500",
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function KanbanBoard({
  tasks,
  isAdmin,
  onSelectTask,
  onMoveTask,
  onCreateInStatus,
}: KanbanBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatusValue | null>(null);
  const now = new Date();

  return (
    <div
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5 items-start"
      aria-label="Kanban task board"
    >
      {TASK_STATUSES.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        const colPoints = colTasks.reduce((s, t) => s + t.storyPoints, 0);
        const isOver = dragOverCol === col.id;

        return (
          <section
            key={col.id}
            aria-label={`${col.label} column (${colTasks.length} tasks)`}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragOverCol !== col.id) setDragOverCol(col.id);
            }}
            onDragLeave={() => {
              if (dragOverCol === col.id) setDragOverCol(null);
            }}
            onDrop={async (e) => {
              e.preventDefault();
              setDragOverCol(null);
              const taskId =
                e.dataTransfer.getData("text/plain") || draggedTaskId;
              setDraggedTaskId(null);
              if (!taskId) return;
              const task = tasks.find((t) => t.id === taskId);
              if (task && task.status !== col.id) {
                await onMoveTask(taskId, col.id);
              }
            }}
            className={`flex min-h-[26rem] flex-col rounded-2xl border p-3 transition-colors ${
              isOver
                ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
            }`}
          >
            {/* Column Header */}
            <header className="mb-3 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${COLUMN_ACCENTS[col.id]}`}
                  aria-hidden="true"
                />
                <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {col.label}
                </h2>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--bg-surface)] px-1.5 text-xs font-semibold tabular-nums text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                  {colTasks.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span
                  className="text-[11px] font-medium tabular-nums text-[var(--text-muted)]"
                  title="Total story points"
                >
                  {colPoints} pts
                </span>
                {isAdmin && onCreateInStatus && (
                  <button
                    type="button"
                    onClick={() => onCreateInStatus(col.id)}
                    aria-label={`Create task in ${col.label}`}
                    title={`New task in ${col.label}`}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </header>

            {/* Cards Stack */}
            <div className="flex flex-1 flex-col gap-2.5">
              {colTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-xs text-[var(--text-muted)]">
                  No tasks in {col.label}
                </div>
              ) : (
                colTasks.map((task) => {
                  const doneSubtasks = task.subtasks.filter(
                    (s) => s.completed
                  ).length;
                  const totalSubtasks = task.subtasks.length;
                  const isOverdue =
                    task.status !== "DONE" &&
                    task.dueDate !== null &&
                    new Date(task.dueDate) < now;

                  return (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedTaskId(task.id);
                        e.dataTransfer.setData("text/plain", task.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverCol(null);
                      }}
                      className={`group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-2xs transition hover:border-[var(--border-strong)] hover:shadow-sm ${
                        draggedTaskId === task.id ? "opacity-50" : ""
                      }`}
                    >
                      {/* Top row: Key + Project + Priority */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: task.project.color }}
                            aria-hidden="true"
                          />
                          <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                            {task.issueKey}
                          </span>
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>

                      {/* Title button (opens detail modal) */}
                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="mt-2 block w-full text-left text-sm font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--brand)]"
                      >
                        {task.title}
                      </button>

                      {/* Labels */}
                      {task.labels.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {task.labels.slice(0, 3).map((label) => (
                            <span
                              key={label}
                              className="rounded-md bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                            >
                              #{label}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Subtasks progress bar */}
                      {totalSubtasks > 0 && (
                        <div className="mt-3 space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <CheckSquare className="h-3 w-3" aria-hidden="true" />
                              Subtasks
                            </span>
                            <span className="tabular-nums font-medium">
                              {doneSubtasks}/{totalSubtasks}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{
                                width: `${Math.round(
                                  (doneSubtasks / totalSubtasks) * 100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Footer Metadata */}
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {task.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${
                                isOverdue
                                  ? "bg-red-500/12 text-red-700 dark:text-red-300"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              {isOverdue ? (
                                <AlertTriangle
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Calendar
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{formatShortDate(task.dueDate)}</span>
                            </span>
                          )}
                          {(task._count?.comments ?? 0) > 0 && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px]"
                              title="Comments"
                            >
                              <MessageSquare
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {task._count?.comments}
                            </span>
                          )}
                          {(task._count?.attachments ?? 0) > 0 && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px]"
                              title="Uploaded files"
                            >
                              <Paperclip
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              {task._count?.attachments}
                            </span>
                          )}
                          <span
                            className="rounded bg-[var(--bg-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]"
                            title="Story Points"
                          >
                            {task.storyPoints}pt
                          </span>
                        </div>

                        <Avatar
                          name={task.assignee.name}
                          color={task.assignee.avatarColor}
                          size="xs"
                        />
                      </div>

                      {/* Accessible keyboard/touch quick status switcher */}
                      <div className="mt-2.5">
                        <label
                          htmlFor={`move-${task.id}`}
                          className="sr-only"
                        >
                          Move {task.issueKey} status
                        </label>
                        <select
                          id={`move-${task.id}`}
                          value={task.status}
                          onChange={(e) =>
                            onMoveTask(
                              task.id,
                              e.target.value as TaskStatusValue
                            )
                          }
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)]"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              Status: {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
