"use client";

import { useState } from "react";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { NativeDialog } from "./NativeDialog";

interface ChangePasswordModalProps {
  open: boolean;
  userEmail: string;
  onClose: () => void;
  onSuccess: () => void;
}

function ChangePasswordForm({
  userEmail,
  onClose,
  onSuccess,
}: {
  userEmail: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to change password.");
        setSubmitting(false);
        return;
      }

      setDone(true);
      setSubmitting(false);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 900);
    } catch {
      setError("Network error while changing password.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input
        type="email"
        name="username"
        autoComplete="username"
        value={userEmail}
        readOnly
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
      />

      {error && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {done && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Password updated successfully.</span>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label
          htmlFor="cp-current"
          className="text-xs font-semibold text-[var(--text-secondary)]"
        >
          Current password <span className="text-red-600">*</span>
        </label>
        <input
          id="cp-current"
          type={showPasswords ? "text" : "password"}
          required
          autoFocus
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="fb-input px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="cp-new"
          className="text-xs font-semibold text-[var(--text-secondary)]"
        >
          New password <span className="text-red-600">*</span>
        </label>
        <input
          id="cp-new"
          type={showPasswords ? "text" : "password"}
          required
          minLength={6}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="At least 6 characters"
          className="fb-input px-3 py-2 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="cp-confirm"
          className="text-xs font-semibold text-[var(--text-secondary)]"
        >
          Confirm new password <span className="text-red-600">*</span>
        </label>
        <input
          id="cp-confirm"
          type={showPasswords ? "text" : "password"}
          required
          minLength={6}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="fb-input px-3 py-2 text-sm"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          aria-pressed={showPasswords}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {showPasswords ? (
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{showPasswords ? "Hide passwords" : "Show passwords"}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || done}
            className="rounded-md bg-[var(--brand)] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--brand-hover)] disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Update password"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function ChangePasswordModal({
  open,
  userEmail,
  onClose,
  onSuccess,
}: ChangePasswordModalProps) {
  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      title="Change Password"
      subtitle={`Update sign-in password for ${userEmail}`}
      maxWidthClass="w-[min(94vw,28rem)]"
    >
      {open && (
        <ChangePasswordForm
          userEmail={userEmail}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </NativeDialog>
  );
}
