"use client";

import { useState } from "react";
import { Paperclip, Plus, Trash2, Upload } from "lucide-react";
import { formatFileSize } from "@/lib/files";
import {
  DAILY_MAX_TASKS,
  DAILY_MIN_TASKS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type PriorityValue,
  type TaskStatusValue,
} from "@/lib/constants";
import type { ProjectSummary, TaskItem, UserSummary } from "@/types/flowboard";
import { NativeDialog } from "./NativeDialog";

interface CreateTaskModalProps {
  open: boolean;
  initialStatus?: TaskStatusValue;
  projects: ProjectSummary[];
  users: UserSummary[];
  tasks: TaskItem[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}

function CreateTaskForm({
  initialStatus,
  projects,
  users,
  tasks,
  onClose,
  onCreated,
}: {
  initialStatus: TaskStatusValue;
  projects: ProjectSummary[];
  users: UserSummary[];
  tasks: TaskItem[];
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const members = users.filter((u) => u.role === "MEMBER");
  const assignableUsers = members.length > 0 ? members : users;

  const todayIso = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [assigneeId, setAssigneeId] = useState(assignableUsers[0]?.id ?? "");
  const [status, setStatus] = useState<TaskStatusValue>(initialStatus);
  const [priority, setPriority] = useState<PriorityValue>("MEDIUM");
  const [storyPoints, setStoryPoints] = useState(3);
  const [dueDate, setDueDate] = useState(todayIso);
  const [labelsText, setLabelsText] = useState("");
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const targetDateKey = dueDate || todayIso;
  const dailyTaskCount = tasks.filter((t) => {
    if (t.assigneeId !== assigneeId) return false;
    const refDate = (t.dueDate ?? t.createdAt).slice(0, 10);
    return refDate === targetDateKey;
  }).length;
  const atDailyMax = dailyTaskCount >= DAILY_MAX_TASKS;
  const belowDailyMinAfterCreate = dailyTaskCount + 1 < DAILY_MIN_TASKS;
  const selectedUserName =
    users.find((u) => u.id === assigneeId)?.name ?? "Selected user";

  function addSubtaskItem() {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [...prev, trimmed]);
    setSubtaskDraft("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          projectId,
          assigneeId,
          status,
          priority,
          storyPoints: Number(storyPoints),
          dueDate: dueDate || null,
          labels: labelsText
            .split(",")
            .map((l) => l.trim())
            .filter(Boolean),
          subtasks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create task.");
        setSubmitting(false);
        return;
      }

      if (queuedFiles.length > 0 && data.task?.id) {
        const fd = new FormData();
        for (const f of queuedFiles) {
          fd.append("files", f);
        }
        const uploadRes = await fetch(
          `/api/tasks/${data.task.id}/attachments`,
          {
            method: "POST",
            body: fd,
          }
        );
        if (!uploadRes.ok) {
          const uploadErr = await uploadRes.json().catch(() => ({}));
          setError(
            uploadErr.error ??
              "Task created, but one or more files failed to upload."
          );
          setSubmitting(false);
          await onCreated();
          return;
        }
      }

      setSubmitting(false);
      onClose();
      await onCreated();
    } catch {
      setError("Network error while creating task.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor="create-task-title" className="text-sm font-medium">
          Task title <span className="text-red-600">*</span>
        </label>
        <input
          id="create-task-title"
          type="text"
          required
          minLength={3}
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Implement sprint burndown API endpoint"
          className="fb-input px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="create-task-desc" className="text-sm font-medium">
          Description
        </label>
        <textarea
          id="create-task-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Acceptance criteria, technical context, or links..."
          className="fb-input px-3.5 py-2 text-sm"
        />
      </div>

      <div className="grid sm:grid-cols-2 gap-3.5">
        <div className="flex flex-col gap-1">
          <label htmlFor="create-task-project" className="text-sm font-medium">
            Project <span className="text-red-600">*</span>
          </label>
          <select
            id="create-task-project"
            required
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="fb-input px-3 py-2 text-sm"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="create-task-assignee" className="text-sm font-medium">
            Assign to <span className="text-red-600">*</span>
          </label>
          <select
            id="create-task-assignee"
            required
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            className="fb-input px-3 py-2 text-sm"
          >
            {assignableUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.jobTitle})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="create-task-status" className="text-sm font-medium">
            Initial column
          </label>
          <select
            id="create-task-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatusValue)}
            className="fb-input px-3 py-2 text-sm"
          >
            {TASK_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="create-task-priority" className="text-sm font-medium">
            Priority
          </label>
          <select
            id="create-task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityValue)}
            className="fb-input px-3 py-2 text-sm"
          >
            {TASK_PRIORITIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="create-task-points" className="text-sm font-medium">
            Story points (1–21)
          </label>
          <input
            id="create-task-points"
            type="number"
            min={1}
            max={21}
            value={storyPoints}
            onChange={(e) => setStoryPoints(Number(e.target.value))}
            className="fb-input px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="create-task-due" className="text-sm font-medium">
            Due date
          </label>
          <input
            id="create-task-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="fb-input px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Daily Cap (Min 2 / Max 5 per day per user) Indicator */}
      <div
        className={`rounded-md border px-3 py-2 text-xs ${
          atDailyMax
            ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
            : belowDailyMinAfterCreate
            ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
            : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]"
        }`}
      >
        <span className="font-semibold">{selectedUserName}</span> has{" "}
        <span className="font-mono font-bold">
          {dailyTaskCount}/{DAILY_MAX_TASKS}
        </span>{" "}
        tasks on <span className="font-mono">{targetDateKey}</span> (daily cap:
        min {DAILY_MIN_TASKS}, max {DAILY_MAX_TASKS}).
        {atDailyMax &&
          " Maximum 5 tasks/day reached — pick another date or assignee."}
        {!atDailyMax &&
          belowDailyMinAfterCreate &&
          ` Add at least ${DAILY_MIN_TASKS - (dailyTaskCount + 1)} more to meet the daily minimum of ${DAILY_MIN_TASKS}.`}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="create-task-labels" className="text-sm font-medium">
          Labels (comma-separated)
        </label>
        <input
          id="create-task-labels"
          type="text"
          value={labelsText}
          onChange={(e) => setLabelsText(e.target.value)}
          placeholder="e.g. backend, api, sprint-13"
          className="fb-input px-3.5 py-2 text-sm"
        />
      </div>

      {/* Subtasks Builder */}
      <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
        <label
          htmlFor="create-task-subtask"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
        >
          Checklist Subtasks (optional)
        </label>
        <div className="flex gap-2">
          <input
            id="create-task-subtask"
            type="text"
            value={subtaskDraft}
            onChange={(e) => setSubtaskDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                addSubtaskItem();
              }
            }}
            placeholder="Add checklist item..."
            className="fb-input flex-1 px-3 py-1.5 text-sm"
          />
          <button
            type="button"
            onClick={addSubtaskItem}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
        {subtasks.length > 0 && (
          <ul className="space-y-1 pt-1">
            {subtasks.map((st, idx) => (
              <li
                key={`${st}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
              >
                <span>{st}</span>
                <button
                  type="button"
                  aria-label={`Remove subtask ${st}`}
                  onClick={() =>
                    setSubtasks((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-[var(--text-muted)] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Attachments Upload (optional) */}
      <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3.5">
        <label
          htmlFor="create-task-files"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
        >
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
          Attach Files (optional, Cloudinary · max 10 MB each)
        </label>
        <div className="flex items-center gap-2">
          <input
            id="create-task-files"
            type="file"
            multiple
            onChange={(e) => {
              const selected = Array.from(e.target.files ?? []);
              if (selected.length > 0) {
                setQueuedFiles((prev) => [...prev, ...selected]);
              }
              e.target.value = "";
            }}
            className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded-lg file:border file:border-[var(--border-strong)] file:bg-[var(--bg-surface)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[var(--text-primary)] hover:file:bg-[var(--bg-surface-muted)]"
          />
        </div>
        {queuedFiles.length > 0 && (
          <ul className="space-y-1 pt-1">
            {queuedFiles.map((f, idx) => (
              <li
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Upload className="h-3 w-3 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                  <span className="truncate font-medium">{f.name}</span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    ({formatFileSize(f.size)})
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`Remove file ${f.name}`}
                  onClick={() =>
                    setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="text-[var(--text-muted)] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-end gap-2.5 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || atDailyMax}
          className="rounded-xl bg-[var(--brand)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
        >
          {submitting ? "Creating..." : "Create Task"}
        </button>
      </div>
    </form>
  );
}

export function CreateTaskModal({
  open,
  initialStatus = "TODO",
  projects,
  users,
  tasks,
  onClose,
  onCreated,
}: CreateTaskModalProps) {
  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="Create & Assign Task"
      subtitle="Only the Workspace Admin can author and assign tasks."
      maxWidthClass="w-[min(94vw,42rem)]"
    >
      {open && (
        <CreateTaskForm
          key={initialStatus}
          initialStatus={initialStatus}
          projects={projects}
          users={users}
          tasks={tasks}
          onClose={onClose}
          onCreated={onCreated}
        />
      )}
    </NativeDialog>
  );
}
