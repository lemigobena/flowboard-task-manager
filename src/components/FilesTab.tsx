"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  formatFileSize,
  getFileCategory,
  isPreviewableImage,
  isPreviewablePdf,
  type FileCategory,
} from "@/lib/files";
import type {
  AttachmentItem,
  ProjectSummary,
  TaskItem,
} from "@/types/flowboard";
import { Avatar } from "./Badges";
import { NativeDialog } from "./NativeDialog";

interface FilesTabProps {
  currentUserId: string;
  isAdmin: boolean;
  tasks: TaskItem[];
  projects: ProjectSummary[];
  refreshSignal: number;
  onSelectTaskId: (taskId: string) => void;
  onFilesChanged: () => Promise<void>;
}

export function FilesTab({
  currentUserId,
  isAdmin,
  tasks,
  projects,
  refreshSignal,
  onSelectTaskId,
  onFilesChanged,
}: FilesTabProps) {
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | FileCategory>(
    "ALL"
  );

  // Quick upload bar state
  const [uploadTaskId, setUploadTaskId] = useState<string>(tasks[0]?.id ?? "");
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<AttachmentItem | null>(null);

  const reloadAttachments = async () => {
    try {
      const res = await fetch("/api/attachments");
      if (res.ok) {
        const data = await res.json();
        setAttachments(data.attachments ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/attachments");
        if (res.ok && active) {
          const data = await res.json();
          setAttachments(data.attachments ?? []);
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

  const effectiveUploadTaskId =
    tasks.some((t) => t.id === uploadTaskId) ? uploadTaskId : tasks[0]?.id ?? "";

  async function handleQuickUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !effectiveUploadTaskId) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      for (const f of Array.from(fileList)) {
        fd.append("files", f);
      }
      const res = await fetch(
        `/api/tasks/${effectiveUploadTaskId}/attachments`,
        {
          method: "POST",
          body: fd,
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to upload file(s).");
        return;
      }
      await reloadAttachments();
      await onFilesChanged();
    } catch {
      setErrorMsg("Network error while uploading file(s).");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(attachmentId: string) {
    setErrorMsg(null);
    const res = await fetch(`/api/attachments/${attachmentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await reloadAttachments();
      await onFilesChanged();
    } else {
      const d = await res.json().catch(() => ({}));
      setErrorMsg(d.error ?? "Could not delete file.");
    }
  }

  const filteredAttachments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attachments.filter((a) => {
      if (projectFilter !== "ALL" && a.task?.project.id !== projectFilter) {
        return false;
      }
      if (
        categoryFilter !== "ALL" &&
        getFileCategory(a.mimeType, a.fileName) !== categoryFilter
      ) {
        return false;
      }
      if (q) {
        const hay =
          `${a.fileName} ${a.task?.issueKey ?? ""} ${a.task?.title ?? ""} ${a.uploadedBy.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [attachments, projectFilter, categoryFilter, searchQuery]);

  const totalSize = filteredAttachments.reduce((s, a) => s + a.sizeBytes, 0);

  return (
    <div className="space-y-6">
      {/* Header + Quick Upload Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {isAdmin ? "All Workspace Uploaded Files" : "My Task Files"}
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            {isAdmin
              ? "Every file attached across all tasks and projects, persisted in Neon PostgreSQL."
              : "All files uploaded to tasks assigned to you, with instant preview and download."}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
          <FolderOpen className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-primary)] tabular-nums">
            {filteredAttachments.length}
          </span>
          <span>
            file{filteredAttachments.length === 1 ? "" : "s"} ({formatFileSize(totalSize)})
          </span>
        </div>
      </div>

      {/* Quick Upload to Any Accessible Task */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <UploadCloud className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
            <span>Upload to Task</span>
          </div>

          {tasks.length === 0 ? (
            <span className="text-xs text-[var(--text-muted)]">
              No tasks available to attach files to yet.
            </span>
          ) : (
            <>
              <label htmlFor="files-tab-task-select" className="sr-only">
                Select target task for upload
              </label>
              <select
                id="files-tab-task-select"
                value={effectiveUploadTaskId}
                onChange={(e) => setUploadTaskId(e.target.value)}
                className="fb-input min-w-[14rem] flex-1 max-w-md px-3 py-1.5 text-xs font-medium"
              >
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.issueKey} — {t.title}
                  </option>
                ))}
              </select>

              <label
                htmlFor="files-tab-upload-input"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--brand-hover)]"
              >
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploading ? "Uploading..." : "Choose & Upload Files"}</span>
              </label>
              <input
                id="files-tab-upload-input"
                type="file"
                multiple
                disabled={uploading}
                onChange={(e) => {
                  handleQuickUpload(e.target.files);
                  e.target.value = "";
                }}
                className="visually-hidden"
              />
            </>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs text-red-600 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <search>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-wrap items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-[13rem] max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <label htmlFor="files-search-input" className="sr-only">
              Search uploaded files
            </label>
            <input
              id="files-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search filename, task key, or uploader..."
              className="fb-input w-full py-1.5 pl-9 pr-3 text-sm"
            />
          </div>

          <label htmlFor="files-project-filter" className="sr-only">
            Filter files by project
          </label>
          <select
            id="files-project-filter"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="fb-input px-3 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <label htmlFor="files-type-filter" className="sr-only">
            Filter files by type
          </label>
          <select
            id="files-type-filter"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as "ALL" | FileCategory)
            }
            className="fb-input px-3 py-1.5 text-xs font-medium"
          >
            <option value="ALL">All File Types</option>
            <option value="image">Images</option>
            <option value="pdf">PDF Documents</option>
            <option value="code">Code &amp; Data</option>
            <option value="document">Other Documents</option>
          </select>
        </form>
      </search>

      {/* Files Table */}
      {loading ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--text-muted)]">
          Loading uploaded files...
        </div>
      ) : filteredAttachments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-2">
          <FolderOpen
            className="mx-auto h-8 w-8 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No uploaded files found
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Upload a file above or open any task card to attach deliverables,
            screenshots, or specs.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xs overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="files-table-caption"
            className="overflow-x-auto max-h-[68vh]"
          >
            <table className="w-full min-w-[780px] border-separate border-spacing-0 text-sm">
              <caption id="files-table-caption" className="visually-hidden">
                Uploaded task attachments
              </caption>
              <thead className="sticky top-0 z-10">
                <tr className="bg-[var(--bg-surface-muted)] text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <th
                    scope="col"
                    className="border-b border-[var(--border-subtle)] px-4 py-3"
                  >
                    File
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[var(--border-subtle)] px-4 py-3"
                  >
                    Task
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[var(--border-subtle)] px-4 py-3"
                  >
                    Size
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[var(--border-subtle)] px-4 py-3"
                  >
                    Uploaded By
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[var(--border-subtle)] px-4 py-3"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[var(--border-subtle)] px-4 py-3 text-right"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAttachments.map((file) => {
                  const cat = getFileCategory(file.mimeType, file.fileName);
                  const canPreview =
                    isPreviewableImage(file.mimeType) ||
                    isPreviewablePdf(file.mimeType, file.fileName);
                  const canDelete =
                    isAdmin || file.uploadedById === currentUserId;

                  return (
                    <tr
                      key={file.id}
                      className="transition hover:bg-[var(--bg-surface-muted)]/60"
                    >
                      <td className="border-b border-[var(--border-subtle)] px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {isPreviewableImage(file.mimeType) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`/api/attachments/${file.id}`}
                              alt={file.fileName}
                              className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] text-[var(--brand)]">
                              {cat === "image" ? (
                                <ImageIcon className="h-4 w-4" aria-hidden="true" />
                              ) : cat === "code" ? (
                                <FileCode2 className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <FileText className="h-4 w-4" aria-hidden="true" />
                              )}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[var(--text-primary)] max-w-[18rem]">
                              {file.fileName}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              {file.mimeType}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="border-b border-[var(--border-subtle)] px-4 py-3">
                        {file.task && (
                          <button
                            type="button"
                            onClick={() => onSelectTaskId(file.task!.id)}
                            className="inline-flex items-center gap-2 text-left text-xs font-medium text-[var(--text-primary)] hover:text-[var(--brand)] hover:underline"
                          >
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: file.task.project.color,
                              }}
                              aria-hidden="true"
                            />
                            <span className="font-mono font-semibold text-[var(--text-muted)]">
                              {file.task.issueKey}
                            </span>
                            <span className="truncate max-w-[14rem]">
                              {file.task.title}
                            </span>
                          </button>
                        )}
                      </td>

                      <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                        {formatFileSize(file.sizeBytes)}
                      </td>

                      <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={file.uploadedBy.name}
                            color={file.uploadedBy.avatarColor}
                            size="xs"
                          />
                          <span className="text-xs font-medium text-[var(--text-primary)]">
                            {file.uploadedBy.name}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-muted)]">
                        <time dateTime={file.createdAt}>
                          {new Date(file.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </time>
                      </td>

                      <td className="whitespace-nowrap border-b border-[var(--border-subtle)] px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => setPreviewFile(file)}
                              aria-label={`Preview ${file.fileName}`}
                              title="Preview file"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          <a
                            href={`/api/attachments/${file.id}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${file.fileName} in new tab`}
                            title="Open in new tab"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </a>
                          <a
                            href={`/api/attachments/${file.id}?download=1`}
                            download={file.fileName}
                            aria-label={`Download ${file.fileName}`}
                            title="Download"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Download className="h-4 w-4" aria-hidden="true" />
                          </a>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(file.id)}
                              aria-label={`Delete ${file.fileName}`}
                              title="Delete"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Preview Dialog for Images & PDFs */}
      <NativeDialog
        open={Boolean(previewFile)}
        onClose={() => setPreviewFile(null)}
        title={previewFile?.fileName ?? "File Preview"}
        subtitle={
          previewFile
            ? `${formatFileSize(previewFile.sizeBytes)} · Uploaded by ${
                previewFile.uploadedBy.name
              }`
            : undefined
        }
        maxWidthClass="w-[min(95vw,56rem)]"
      >
        {previewFile && (
          <div className="space-y-4">
            {isPreviewableImage(previewFile.mimeType) ? (
              <div className="flex justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/attachments/${previewFile.id}`}
                  alt={previewFile.fileName}
                  className="max-h-[65dvh] w-auto rounded-lg object-contain"
                />
              </div>
            ) : isPreviewablePdf(previewFile.mimeType, previewFile.fileName) ? (
              <iframe
                title={`PDF preview: ${previewFile.fileName}`}
                src={`/api/attachments/${previewFile.id}`}
                className="h-[65dvh] w-full rounded-xl border border-[var(--border-subtle)]"
              />
            ) : null}

            <div className="flex justify-end gap-2">
              <a
                href={`/api/attachments/${previewFile.id}?download=1`}
                download={previewFile.fileName}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download File
              </a>
            </div>
          </div>
        )}
      </NativeDialog>
    </div>
  );
}
