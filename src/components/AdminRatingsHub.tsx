"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Star,
  Trash2,
  UserCheck,
} from "lucide-react";
import type { AdminUserMetrics } from "@/types/flowboard";
import { Avatar, StarRatingDisplay, StarRatingInput } from "./Badges";
import { NativeDialog } from "./NativeDialog";

interface AdminRatingsHubProps {
  refreshSignal: number;
  onFilterByMember: (userId: string) => void;
}

export function AdminRatingsHub({
  refreshSignal,
  onFilterByMember,
}: AdminRatingsHubProps) {
  const [users, setUsers] = useState<AdminUserMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMember, setSelectedMember] =
    useState<AdminUserMetrics | null>(null);

  // Rating Form state
  const [score, setScore] = useState(5);
  const [qualityScore, setQualityScore] = useState(5);
  const [timelinessScore, setTimelinessScore] = useState(4);
  const [communicationScore, setCommunicationScore] = useState(5);
  const [period, setPeriod] = useState("Sprint 12");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const refreshUsers = async () => {
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        const allUsers: AdminUserMetrics[] = data.users ?? [];
        setUsers(allUsers);
        if (selectedMember) {
          const updatedSelected = allUsers.find(
            (u) => u.id === selectedMember.id
          );
          if (updatedSelected) setSelectedMember(updatedSelected);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function fetchUsers() {
      try {
        const res = await fetch("/api/users");
        if (res.ok && active) {
          const data = await res.json();
          setUsers(data.users ?? []);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchUsers();
    return () => {
      active = false;
    };
  }, [refreshSignal]);

  const members = users.filter((u) => u.role === "MEMBER");

  async function handleSubmitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember) return;
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedMember.id,
          score,
          qualityScore,
          timelinessScore,
          communicationScore,
          period,
          feedback,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Failed to save rating.");
        setSubmitting(false);
        return;
      }

      setFeedback("");
      setStatusNotice(`Saved rating for ${selectedMember.name}.`);
      setSubmitting(false);
      await refreshUsers();
    } catch {
      setFormError("Network error while saving rating.");
      setSubmitting(false);
    }
  }

  async function handleDeleteRating(ratingId: string) {
    const res = await fetch(`/api/ratings/${ratingId}`, { method: "DELETE" });
    if (res.ok) {
      await refreshUsers();
    }
  }

  if (loading && users.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--text-muted)]">
        Loading team performance &amp; ratings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Team Performance &amp; Admin User Ratings
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Inspect each member&apos;s delivery metrics and submit structured 1–5
            star ratings and sprint feedback.
          </p>
        </div>
        {statusNotice && (
          <div
            role="status"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {statusNotice}
          </div>
        )}
      </div>

      {/* Member Scorecard Grid */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {members.map((member) => (
          <article
            key={member.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xs transition hover:border-[var(--border-strong)]"
          >
            <div className="space-y-4">
              {/* Top Profile + Rating */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={member.name}
                    color={member.avatarColor}
                    size="lg"
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
                      {member.name}
                    </h3>
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {member.jobTitle}
                    </p>
                  </div>
                </div>

                {member.metrics.avgScore !== null ? (
                  <div className="shrink-0 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-right">
                    <StarRatingDisplay
                      score={member.metrics.avgScore}
                      size="sm"
                    />
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {member.metrics.ratingsCount} review
                      {member.metrics.ratingsCount === 1 ? "" : "s"}
                    </p>
                  </div>
                ) : (
                  <span className="shrink-0 rounded-full bg-[var(--bg-surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                    Unrated
                  </span>
                )}
              </div>

              {/* Task Performance Metrics */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-center">
                <div>
                  <div className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                    {member.metrics.completionRate}%
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Completion
                  </div>
                </div>
                <div>
                  <div className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                    {member.metrics.onTimeRate}%
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    On-Time
                  </div>
                </div>
                <div>
                  <div className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
                    {member.metrics.completedPoints}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      /{member.metrics.totalPoints}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Points
                  </div>
                </div>
              </div>

              {/* Status details */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <span>
                  {member.metrics.completedTasks} done &middot;{" "}
                  {member.metrics.inProgressTasks} active &middot;{" "}
                  {member.metrics.totalTasks} total
                </span>
                {member.metrics.overdueTasks > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-red-500/12 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:text-red-300">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    {member.metrics.overdueTasks} overdue
                  </span>
                )}
              </div>

              {/* Latest Review Snippet */}
              {member.ratings[0] && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/60 p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold text-[var(--text-secondary)] mb-1">
                    <span>Latest: {member.ratings[0].period}</span>
                    <span>{member.ratings[0].score}/5</span>
                  </div>
                  <p className="line-clamp-2 text-[var(--text-muted)]">
                    &ldquo;{member.ratings[0].feedback}&rdquo;
                  </p>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-5 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedMember(member);
                  setFormError(null);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--brand-hover)]"
              >
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                Rate Member
              </button>
              <button
                type="button"
                onClick={() => onFilterByMember(member.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-muted)]"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                View Tasks
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Rate Member Modal */}
      <NativeDialog
        open={Boolean(selectedMember)}
        onClose={() => setSelectedMember(null)}
        title={
          selectedMember
            ? `Performance Rating · ${selectedMember.name}`
            : "Rate Member"
        }
        subtitle={
          selectedMember
            ? `${selectedMember.jobTitle} · ${selectedMember.metrics.completedTasks}/${selectedMember.metrics.totalTasks} tasks completed (${selectedMember.metrics.completionRate}%)`
            : undefined
        }
        maxWidthClass="w-[min(95vw,44rem)]"
      >
        {selectedMember && (
          <div className="space-y-6">
            <form onSubmit={handleSubmitRating} className="space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-500/10 p-3 text-sm text-red-600"
                >
                  {formError}
                </div>
              )}

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  <Award className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  Score Dimensions (1–5)
                </div>
                <StarRatingInput
                  label="Overall Rating"
                  value={score}
                  onChange={setScore}
                />
                <StarRatingInput
                  label="Work Quality"
                  value={qualityScore}
                  onChange={setQualityScore}
                />
                <StarRatingInput
                  label="Timeliness & Deadlines"
                  value={timelinessScore}
                  onChange={setTimelinessScore}
                />
                <StarRatingInput
                  label="Communication"
                  value={communicationScore}
                  onChange={setCommunicationScore}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="rating-period" className="text-sm font-medium">
                  Evaluation Period <span className="text-red-600">*</span>
                </label>
                <input
                  id="rating-period"
                  type="text"
                  required
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="e.g. Sprint 12 or Q4 2026"
                  className="fb-input px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="rating-feedback" className="text-sm font-medium">
                  Performance Feedback <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="rating-feedback"
                  required
                  minLength={5}
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Highlight strengths, delivery consistency, and growth areas..."
                  className="fb-input px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[var(--brand)] px-5 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit Rating"}
                </button>
              </div>
            </form>

            {/* Rating History for this Member */}
            <section className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Past Ratings ({selectedMember.ratings.length})
              </h3>
              {selectedMember.ratings.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No previous ratings for {selectedMember.name}.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {selectedMember.ratings.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {r.period}
                          </span>
                          <StarRatingDisplay score={r.score} />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteRating(r.id)}
                          aria-label={`Delete rating for ${r.period}`}
                          className="text-[var(--text-muted)] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)]">
                        {r.feedback}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Quality {r.qualityScore}/5 &middot; Timeliness{" "}
                        {r.timelinessScore}/5 &middot; Communication{" "}
                        {r.communicationScore}/5 &middot;{" "}
                        {new Date(r.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </NativeDialog>
    </div>
  );
}
