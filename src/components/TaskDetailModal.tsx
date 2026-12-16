"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  CheckSquare,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  Send,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type PriorityValue,
  type TaskStatusValue,
} from "@/lib/constants";
import { formatFileSize, getFileCategory } from "@/lib/files";
import type { ProjectSummary, TaskItem, UserSummary } from "@/types/flowboard";
import { Avatar, PriorityBadge, StatusBadge } from "./Badges";
import { NativeDialog } from "./NativeDialog";

interface TaskDetailModalProps {
  taskId: string | null;
  currentUserId: string;
  isAdmin: boolean;
  projects: ProjectSummary[];
  users: UserSummary[];
  onClose: () => void;
  onTaskUpdated: () => Promise<void>;
}

function TaskDetailContent({
  taskId,
  currentUserId,
  isAdmin,
  projects,
  users,
  onClose,
  onTaskUpdated,
  onLoadedMeta,
}: {
  taskId: string;
  currentUserId: string;
  isAdmin: boolean;
  projects: ProjectSummary[];
  users: UserSummary[];
  onClose: () => void;
  onTaskUpdated: () => Promise<void>;
  onLoadedMeta: (title: string, subtitle: string) => void;
}) {
  const [task, setTask] = useState<TaskItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentBody, setCommentBody] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editAssigneeId, setEditAssigneeId] = useState("");
  const [editProjectId, setEditProjectId] = useState("");
  const [editPriority, setEditPriority] = useState<PriorityValue>("MEDIUM");
  const [editPoints, setEditPoints] = useState(3);
  const [editDueDate, setEditDueDate] = useState("");
  const [editLabels, setEditLabels] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function hydrateTask(loaded: TaskItem) {
    setTask(loaded);
    setEditTitle(loaded.title);
    setEditDesc(loaded.description);
    setEditAssigneeId(loaded.assigneeId);
    setEditProjectId(loaded.projectId);
    setEditPriority(loaded.priority);
    setEditPoints(loaded.storyPoints);
    setEditDueDate(loaded.dueDate ? loaded.dueDate.slice(0, 10) : "");
    setEditLabels(loaded.labels.join(", "));
    onLoadedMeta(
      `${loaded.issueKey} · ${loaded.title}`,
      `${loaded.project.name} · Authored by ${loaded.createdBy.name} (Admin)`
    );
  }

  async function reloadCurrentTask(id: string) {
    try {
      const res = await fetch(`/api/tasks/${id}`);
      if (!res.ok) {
        const d = await res.json();
        setErrorMsg(d.error ?? "Failed to load task.");
        return;
      }
      const data = await res.json();
      hydrateTask(data.task);
    } catch {
      setErrorMsg("Unable to load task details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch(`/api/tasks/${taskId}`);
        if (!active) return;
        if (!res.ok) {
          const d = await res.json();
          setErrorMsg(d.error ?? "Failed to load task.");
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (active) {
          hydrateTask(data.task);
          setLoading(false);
        }
      } catch {
        if (active) {
          setErrorMsg("Unable to load task details.");
          setLoading(false);
        }
      }
    }
    init();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  async function handleStatusChange(nextStatus: TaskStatusValue) {
    if (!task) return;
    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await reloadCurrentTask(task.id);
      await onTaskUpdated();
    }
  }

  async function handleToggleSubtask(subtaskId: string, completed: boolean) {
    if (!task) return;
    const res = await fetch(`/api/tasks/${task.id}/subtasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subtaskId, completed }),
    });
    if (res.ok) {
      await reloadCurrentTask(task.id);
      await onTaskUpdated();
    }
  }

  async function handleAddSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !newSubtaskTitle.trim()) return;
    const res = await fetch(`/api/tasks/${task.id}/subtasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newSubtaskTitle.trim() }),
    });
    if (res.ok) {
      setNewSubtaskTitle("");
      await reloadCurrentTask(task.id);
      await onTaskUpdated();
    }
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !commentBody.trim()) return;
    setPostingComment(true);
    try {
      const res = await fetch(`/api/tasks/${task.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      if (res.ok) {
        setCommentBody("");
        await reloadCurrentTask(task.id);
        await onTaskUpdated();
      }
    } finally {
      setPostingComment(false);
    }
  }

  async function handleSaveAdminEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!task || !isAdmin) return;
    setSavingEdit(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          description: editDesc,
          assigneeId: editAssigneeId,
          projectId: editProjectId,
          priority: editPriority,
          storyPoints: Number(editPoints),
          dueDate: editDueDate || null,
          labels: editLabels
            .split(",")
            .map((l) => l.trim())
            .filter(Boolean),
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setErrorMsg(d.error ?? "Failed to save edits.");
        setSavingEdit(false);
        return;
      }
      setEditing(false);
      await reloadCurrentTask(task.id);
      await onTaskUpdated();
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteTask() {
    if (!task || !isAdmin) return;
    const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (res.ok) {
      onClose();
      await onTaskUpdated();
    }
  }

  async function handleUploadFiles(fileList: FileList | File[]) {
    if (!task) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setErrorMsg(null);
    setUploadingFiles(true);
    try {
      const fd = new FormData();
      for (const f of files) {
        fd.append("files", f);
      }
      const res = await fetch(`/api/tasks/${task.id}/attachments`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to upload file(s).");
        return;
      }
      await reloadCurrentTask(task.id);
      await onTaskUpdated();
    } catch {
      setErrorMsg("Network error while uploading files.");
    } finally {
      setUploadingFiles(false);
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    if (!task) return;
    const res = await fetch(`/api/attachments/${attachmentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await reloadCurrentTask(task.id);
      await onTaskUpdated();
    } else {
      const data = await res.json().catch(() => ({}));
      setErrorMsg(data.error ?? "Could not delete file.");
    }
  }

  if (loading && !task) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-muted)]">
        Loading task details...
      </div>
    );
  }

  if (errorMsg && !task) {
    return (
      <div role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-600">
        {errorMsg}
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
          {errorMsg}
        </div>
      )}

      {isAdmin ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2.5">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Admin Task Controls
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              {editing ? "Cancel Edit" : "Edit Task"}
            </button>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDeleteTask}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Keep
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
          <Lock
            className="h-3.5 w-3.5 text-[var(--brand)] shrink-0"
            aria-hidden="true"
          />
          <span>
            Task details &amp; assignment are authored solely by the Workspace Admin. You can update workflow status, complete subtasks, and post comments.
          </span>
        </div>
      )}

      {editing && isAdmin ? (
        <form onSubmit={handleSaveAdminEdit} className="space-y-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="edit-task-title" className="text-xs font-semibold">
              Title
            </label>
            <input
              id="edit-task-title"
              type="text"
              required
              minLength={3}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="fb-input px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="edit-task-desc" className="text-xs font-semibold">
              Description
            </label>
            <textarea
              id="edit-task-desc"
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="fb-input px-3 py-2 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="edit-task-project" className="text-xs font-semibold">
                Project
              </label>
              <select
                id="edit-task-project"
                value={editProjectId}
                onChange={(e) => setEditProjectId(e.target.value)}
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
              <label htmlFor="edit-task-assignee" className="text-xs font-semibold">
                Assignee
              </label>
              <select
                id="edit-task-assignee"
                value={editAssigneeId}
                onChange={(e) => setEditAssigneeId(e.target.value)}
                className="fb-input px-3 py-2 text-sm"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.jobTitle})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="edit-task-priority" className="text-xs font-semibold">
                Priority
              </label>
              <select
                id="edit-task-priority"
                value={editPriority}
                onChange={(e) =>
                  setEditPriority(e.target.value as PriorityValue)
                }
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
              <label htmlFor="edit-task-points" className="text-xs font-semibold">
                Story Points (1–21)
              </label>
              <input
                id="edit-task-points"
                type="number"
                min={1}
                max={21}
                value={editPoints}
                onChange={(e) => setEditPoints(Number(e.target.value))}
                className="fb-input px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="edit-task-due" className="text-xs font-semibold">
                Due Date
              </label>
              <input
                id="edit-task-due"
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                className="fb-input px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="edit-task-labels" className="text-xs font-semibold">
                Labels (comma-separated)
              </label>
              <input
                id="edit-task-labels"
                type="text"
                value={editLabels}
                onChange={(e) => setEditLabels(e.target.value)}
                className="fb-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="rounded-xl bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
            >
              {savingEdit ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-7 space-y-6">
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Description
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                {task.description}
              </p>
              {task.labels.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {task.labels.map((label) => (
                    <span
                      key={label}
                      className="rounded-md bg-[var(--bg-surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]"
                    >
                      #{label}
                    </span>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  Subtasks ({task.subtasks.filter((s) => s.completed).length}/
                  {task.subtasks.length})
                </h2>
              </div>

              {task.subtasks.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No subtasks attached.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {task.subtasks.map((st) => (
                    <label
                      key={st.id}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2 text-sm transition hover:border-[var(--border-strong)]"
                    >
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={(e) =>
                          handleToggleSubtask(st.id, e.target.checked)
                        }
                        className="h-4 w-4 rounded"
                      />
                      <span
                        className={
                          st.completed
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                        }
                      >
                        {st.title}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {isAdmin && (
                <form onSubmit={handleAddSubtask} className="flex gap-2">
                  <label htmlFor="new-subtask-input" className="sr-only">
                    Add subtask
                  </label>
                  <input
                    id="new-subtask-input"
                    type="text"
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="Add a subtask..."
                    className="fb-input flex-1 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </form>
              )}
            </section>

            {/* Uploaded Files & Attachments Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                  Files &amp; Attachments ({task.attachments?.length ?? 0})
                </h2>
                <span className="text-[11px] text-[var(--text-muted)]">
                  Cloudinary &middot; Max 10 MB / file
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files.length > 0) {
                    handleUploadFiles(e.dataTransfer.files);
                  }
                }}
                className={`rounded-xl border border-dashed p-3.5 transition ${
                  dragActive
                    ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-surface-muted)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <UploadCloud
                      className="h-4 w-4 text-[var(--brand)] shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {uploadingFiles
                        ? "Uploading to Cloudinary..."
                        : "Drag & drop files here or choose from your device"}
                    </span>
                  </div>
                  <label
                    htmlFor="task-detail-file-upload"
                    className="cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-muted)]"
                  >
                    {uploadingFiles ? "Uploading..." : "Upload File"}
                  </label>
                  <input
                    id="task-detail-file-upload"
                    type="file"
                    multiple
                    disabled={uploadingFiles}
                    onChange={(e) => {
                      if (e.target.files) {
                        handleUploadFiles(e.target.files);
                      }
                      e.target.value = "";
                    }}
                    className="visually-hidden"
                  />
                </div>
              </div>

              {(task.attachments ?? []).length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No files uploaded to this task yet.
                </p>
              ) : (
                <ul className="space-y-2">
                  {(task.attachments ?? []).map((file) => {
                    const cat = getFileCategory(file.mimeType, file.fileName);
                    const canDelete =
                      isAdmin || file.uploadedById === currentUserId;
                    return (
                      <li
                        key={file.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--brand)]">
                            {cat === "image" ? (
                              <ImageIcon className="h-4 w-4" aria-hidden="true" />
                            ) : cat === "code" ? (
                              <FileCode2 className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <FileText className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {file.fileName}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {formatFileSize(file.sizeBytes)} &middot;{" "}
                              {file.uploadedBy.name} &middot;{" "}
                              {new Date(file.createdAt).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric" }
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={file.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${file.fileName}`}
                            title="Open file on Cloudinary"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          <a
                            href={`/api/attachments/${file.id}?download=1`}
                            download={file.fileName}
                            aria-label={`Download ${file.fileName}`}
                            title="Download file"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteAttachment(file.id)}
                              aria-label={`Delete ${file.fileName}`}
                              title="Delete file"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Discussion ({task.comments?.length ?? 0})
              </h2>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {(task.comments ?? []).length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No comments yet. Share a progress update below.
                  </p>
                ) : (
                  (task.comments ?? []).map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={c.author.name}
                            color={c.author.avatarColor}
                            size="xs"
                          />
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {c.author.name}
                          </span>
                          {c.author.role === "ADMIN" && (
                            <span className="rounded bg-indigo-600/15 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                              ADMIN
                            </span>
                          )}
                        </div>
                        <time className="text-[11px] text-[var(--text-muted)]">
                          {new Date(c.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </time>
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                        {c.body}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handlePostComment} className="flex gap-2">
                <label htmlFor="task-comment-input" className="sr-only">
                  Write a comment
                </label>
                <input
                  id="task-comment-input"
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write a progress update or question..."
                  className="fb-input flex-1 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentBody.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--brand-hover)] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Post
                </button>
              </form>
            </section>
          </div>

          <aside className="md:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 space-y-3.5 text-sm">
              <div>
                <label
                  htmlFor="detail-status-select"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5"
                >
                  Workflow Status
                </label>
                <div className="flex items-center gap-2">
                  <StatusBadge status={task.status} />
                  <select
                    id="detail-status-select"
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(e.target.value as TaskStatusValue)
                    }
                    className="fb-input flex-1 px-2.5 py-1.5 text-xs font-medium"
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Priority
                </span>
                <PriorityBadge priority={task.priority} />
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Assignee
                </span>
                <div className="flex items-center gap-2">
                  <Avatar
                    name={task.assignee.name}
                    color={task.assignee.avatarColor}
                    size="xs"
                  />
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {task.assignee.name}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Story Points
                </span>
                <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)]">
                  {task.storyPoints} pts
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Due Date
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-primary)]">
                  <Calendar
                    className="h-3.5 w-3.5 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "None"}
                </span>
              </div>

              {task.completedAt && (
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-xs font-medium text-[var(--text-muted)]">
                    Completed
                  </span>
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {new Date(task.completedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
              <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Recent Activity
              </h3>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                {(task.activities ?? []).length === 0 ? (
                  <li className="text-[var(--text-muted)]">No recent events.</li>
                ) : (
                  (task.activities ?? []).map((act) => (
                    <li key={act.id} className="leading-snug">
                      <span>{act.details}</span>
                      <span className="ml-1.5 text-[10px] text-[var(--text-muted)]">
                        (
                        {new Date(act.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                        )
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export function TaskDetailModal({
  taskId,
  currentUserId,
  isAdmin,
  projects,
  users,
  onClose,
  onTaskUpdated,
}: TaskDetailModalProps) {
  const [headerMeta, setHeaderMeta] = useState<{
    title: string;
    subtitle?: string;
  }>({ title: "Task Details" });

  return (
    <NativeDialog
      open={Boolean(taskId)}
      onClose={() => {
        setHeaderMeta({ title: "Task Details" });
        onClose();
      }}
      title={taskId ? headerMeta.title : "Task Details"}
      subtitle={taskId ? headerMeta.subtitle : undefined}
      maxWidthClass="w-[min(95vw,56rem)]"
    >
      {taskId && (
        <TaskDetailContent
          key={taskId}
          taskId={taskId}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          projects={projects}
          users={users}
          onClose={onClose}
          onTaskUpdated={onTaskUpdated}
          onLoadedMeta={(title, subtitle) =>
            setHeaderMeta({ title, subtitle })
          }
        />
      )}
    </NativeDialog>
  );
}
