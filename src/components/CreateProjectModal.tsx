"use client";

import { useState } from "react";
import { NativeDialog } from "./NativeDialog";

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

const PROJECT_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
];

export function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: CreateProjectModalProps) {
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, name, description, color }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create project.");
        setSubmitting(false);
        return;
      }

      setKey("");
      setName("");
      setDescription("");
      setSubmitting(false);
      onClose();
      await onCreated();
    } catch {
      setError("Network error while creating project.");
      setSubmitting(false);
    }
  }

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="Create Project"
      subtitle="Organize tasks under a Jira-style issue key prefix."
      maxWidthClass="w-[min(94vw,32rem)]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-1 flex flex-col gap-1">
            <label htmlFor="proj-key" className="text-sm font-medium">
              Key <span className="text-red-600">*</span>
            </label>
            <input
              id="proj-key"
              type="text"
              required
              maxLength={8}
              pattern="[A-Za-z0-9]{2,8}"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="MOB"
              className="fb-input px-3 py-2 font-mono text-sm uppercase"
            />
          </div>

          <div className="col-span-2 flex flex-col gap-1">
            <label htmlFor="proj-name" className="text-sm font-medium">
              Project name <span className="text-red-600">*</span>
            </label>
            <input
              id="proj-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mobile Companion"
              className="fb-input px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="proj-desc" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="proj-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope and deliverables for this project..."
            className="fb-input px-3 py-2 text-sm"
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Accent color</legend>
          <div className="flex items-center gap-2.5">
            {PROJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Select color ${c}`}
                aria-pressed={color === c}
                className={`h-7 w-7 rounded-full transition ${
                  color === c ? "ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]" : ""
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create Project"}
          </button>
        </div>
      </form>
    </NativeDialog>
  );
}
