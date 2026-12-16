"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  FolderOpen,
  FolderPlus,
  Kanban,
  ListTodo,
  Lock,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import {
  TASK_PRIORITIES,
  type PriorityValue,
  type TaskStatusValue,
} from "@/lib/constants";
import type { ProjectSummary, TaskItem, UserSummary } from "@/types/flowboard";
import { AdminRatingsHub } from "./AdminRatingsHub";
import { AnalyticsDashboard } from "./AnalyticsDashboard";
import { Avatar } from "./Badges";
import { CreateProjectModal } from "./CreateProjectModal";
import { CreateTaskModal } from "./CreateTaskModal";
import { FilesTab } from "./FilesTab";
import { KanbanBoard } from "./KanbanBoard";
import { TaskDetailModal } from "./TaskDetailModal";
import { TaskTable } from "./TaskTable";
import { ThemeToggle } from "./ThemeToggle";

type ActiveView = "board" | "list" | "files" | "analytics" | "ratings";

interface WorkspaceShellProps {
  currentUser: UserSummary;
  initialProjects: ProjectSummary[];
  initialTasks: TaskItem[];
  initialUsers: UserSummary[];
}

export function WorkspaceShell({
  currentUser,
  initialProjects,
  initialTasks,
  initialUsers,
}: WorkspaceShellProps) {
  const router = useRouter();
  const isAdmin = currentUser.role === "ADMIN";

  const [view, setView] = useState<ActiveView>("board");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [projects, setProjects] = useState<ProjectSummary[]>(initialProjects);
  const [tasks, setTasks] = useState<TaskItem[]>(initialTasks);
  const [users] = useState<UserSummary[]>(initialUsers);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("ALL");

  // Modals
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] =
    useState<TaskStatusValue>("TODO");
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  // Signals & Toast
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [toast, setToast] = useState<{
    message: string;
    tone: "info" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, tone: "info" | "error" = "info") => {
      setToast({ message, tone });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3500);
    },
    []
  );

  const refreshWorkspaceData = useCallback(async () => {
    const [tasksRes, projectsRes] = await Promise.all([
      fetch("/api/tasks"),
      fetch("/api/projects"),
    ]);
    if (tasksRes.ok) {
      const td = await tasksRes.json();
      setTasks(td.tasks ?? []);
    }
    if (projectsRes.ok) {
      const pd = await projectsRes.json();
      setProjects(pd.projects ?? []);
    }
    setRefreshSignal((n) => n + 1);
  }, []);

  async function handleMoveTask(taskId: string, newStatus: TaskStatusValue) {
    const previousTasks = tasks;
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.status === newStatus) return;

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const d = await res.json();
        setTasks(previousTasks);
        showToast(d.error ?? "Could not update task status.", "error");
        return;
      }

      const data = await res.json();
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? data.task : t))
      );
      setRefreshSignal((n) => n + 1);
      showToast(`Moved ${target.issueKey} to ${newStatus.replace("_", " ")}`);
    } catch {
      setTasks(previousTasks);
      showToast("Network error updating task.", "error");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (projectFilter !== "ALL" && t.projectId !== projectFilter) return false;
      if (priorityFilter !== "ALL" && t.priority !== priorityFilter)
        return false;
      if (isAdmin && assigneeFilter !== "ALL" && t.assigneeId !== assigneeFilter)
        return false;
      if (q) {
        const haystack =
          `${t.issueKey} ${t.title} ${t.description} ${t.labels.join(" ")}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    tasks,
    projectFilter,
    priorityFilter,
    assigneeFilter,
    searchQuery,
    isAdmin,
  ]);

  const hasActiveFilters =
    projectFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    (isAdmin && assigneeFilter !== "ALL") ||
    searchQuery.trim().length > 0;

  const navItems: {
    id: ActiveView;
    label: string;
    Icon: typeof Kanban;
    adminOnly?: boolean;
  }[] = [
    { id: "board", label: isAdmin ? "Workspace Board" : "My Kanban Board", Icon: Kanban },
    { id: "list", label: isAdmin ? "All Tasks List" : "My Task List", Icon: ListTodo },
    { id: "files", label: "Uploaded Files", Icon: FolderOpen },
    { id: "analytics", label: "Task Analytics", Icon: BarChart3 },
    ...(isAdmin
      ? [{ id: "ratings" as const, label: "Team & Ratings", Icon: Star, adminOnly: true }]
      : []),
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand)] text-white shadow-xs">
              <Kanban className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <div className="text-base font-bold tracking-tight text-[var(--text-primary)]">
                FlowBoard
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {isAdmin ? "Admin Console" : "Member Workspace"}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Workspace navigation" className="space-y-1">
          {navItems.map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setView(id);
                  setMobileMenuOpen(false);
                }}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[var(--brand-soft)] text-[var(--brand-soft-text)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Projects */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Projects
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setCreateProjectOpen(true)}
                aria-label="Create project"
                title="New project"
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
              >
                <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setProjectFilter("ALL");
                if (view !== "board" && view !== "list") setView("board");
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                projectFilter === "ALL"
                  ? "bg-[var(--bg-surface-muted)] text-[var(--text-primary)] font-semibold"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
              }`}
            >
              <span>All Projects</span>
              <span className="tabular-nums text-[var(--text-muted)]">
                {tasks.length}
              </span>
            </button>

            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setProjectFilter(p.id);
                  if (view !== "board" && view !== "list")
                    setView("board");
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                  projectFilter === p.id
                    ? "bg-[var(--bg-surface-muted)] text-[var(--text-primary)] font-semibold"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: p.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{p.name}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                  {p._count?.tasks ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Policy + Profile */}
      <div className="space-y-3 pt-4 border-t border-[var(--border-subtle)]">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] p-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
            {isAdmin ? (
              <ShieldCheck
                className="h-3.5 w-3.5 text-indigo-500"
                aria-hidden="true"
              />
            ) : (
              <Lock className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            )}
            <span>{isAdmin ? "Sole Task Author" : "Read & Execute Role"}</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
            {isAdmin
              ? "You are the only account authorized to create tasks, assign work, and rate team members."
              : "Only the Workspace Admin writes tasks. You see tasks assigned to you and can update progress."}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar
              name={currentUser.name}
              color={currentUser.avatarColor}
              size="sm"
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {currentUser.name}
              </div>
              <div className="truncate text-[11px] text-[var(--text-muted)]">
                {currentUser.jobTitle}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex bg-[var(--bg-app)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="sticky top-0 h-dvh overflow-y-auto">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] h-full overflow-y-auto">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  {navItems.find((n) => n.id === view)?.label}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isAdmin
                      ? "bg-indigo-600 text-white"
                      : "bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <UserCheck className="h-3 w-3" aria-hidden="true" />
                  )}
                  {isAdmin ? "Admin" : "Member"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  setCreateTaskStatus("TODO");
                  setCreateTaskOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--brand-hover)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Task</span>
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Tasks assigned by Admin
              </span>
            )}
          </div>
        </header>

        {/* Filter Bar for Board & List Views */}
        {(view === "board" || view === "list") && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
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
                  <label htmlFor="workspace-search" className="sr-only">
                    Search tasks
                  </label>
                  <input
                    id="workspace-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search key, title, or label..."
                    className="fb-input w-full py-1.5 pl-9 pr-3 text-sm"
                  />
                </div>

                <label htmlFor="filter-project" className="sr-only">
                  Filter by project
                </label>
                <select
                  id="filter-project"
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

                <label htmlFor="filter-priority" className="sr-only">
                  Filter by priority
                </label>
                <select
                  id="filter-priority"
                  value={priorityFilter}
                  onChange={(e) =>
                    setPriorityFilter(e.target.value as PriorityValue | "ALL")
                  }
                  className="fb-input px-3 py-1.5 text-xs font-medium"
                >
                  <option value="ALL">All Priorities</option>
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>

                {isAdmin && (
                  <>
                    <label htmlFor="filter-assignee" className="sr-only">
                      Filter by assignee
                    </label>
                    <select
                      id="filter-assignee"
                      value={assigneeFilter}
                      onChange={(e) => setAssigneeFilter(e.target.value)}
                      className="fb-input px-3 py-1.5 text-xs font-medium"
                    >
                      <option value="ALL">All Assignees</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setProjectFilter("ALL");
                      setPriorityFilter("ALL");
                      setAssigneeFilter("ALL");
                    }}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
                  >
                    Clear filters
                  </button>
                )}

                <span className="ml-auto text-xs font-medium text-[var(--text-muted)] tabular-nums">
                  Showing {filteredTasks.length} of {tasks.length} tasks
                </span>
              </form>
            </search>
          </div>
        )}

        {/* Toast Live Region */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-40 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg ${
              toast.tone === "error"
                ? "border-red-500/40 bg-red-600 text-white"
                : "border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
            }`}
          >
            {toast.message}
          </div>
        )}

        {/* Main View Canvas */}
        <main className="flex-1 p-4 sm:p-6">
          {view === "board" && (
            <KanbanBoard
              tasks={filteredTasks}
              isAdmin={isAdmin}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
              onMoveTask={handleMoveTask}
              onCreateInStatus={(status) => {
                setCreateTaskStatus(status);
                setCreateTaskOpen(true);
              }}
            />
          )}

          {view === "list" && (
            <TaskTable
              tasks={filteredTasks}
              isAdmin={isAdmin}
              onSelectTask={(t) => setSelectedTaskId(t.id)}
              onMoveTask={handleMoveTask}
            />
          )}

          {view === "files" && (
            <FilesTab
              currentUserId={currentUser.id}
              isAdmin={isAdmin}
              tasks={tasks}
              projects={projects}
              refreshSignal={refreshSignal}
              onSelectTaskId={(id) => setSelectedTaskId(id)}
              onFilesChanged={refreshWorkspaceData}
            />
          )}

          {view === "analytics" && (
            <AnalyticsDashboard
              isAdmin={isAdmin}
              onSelectTaskId={(id) => setSelectedTaskId(id)}
              refreshSignal={refreshSignal}
            />
          )}

          {view === "ratings" && isAdmin && (
            <AdminRatingsHub
              refreshSignal={refreshSignal}
              onFilterByMember={(userId) => {
                setAssigneeFilter(userId);
                setView("board");
              }}
            />
          )}
        </main>
      </div>

      {/* Dialogs */}
      <TaskDetailModal
        taskId={selectedTaskId}
        currentUserId={currentUser.id}
        isAdmin={isAdmin}
        projects={projects}
        users={users}
        onClose={() => setSelectedTaskId(null)}
        onTaskUpdated={refreshWorkspaceData}
      />

      {isAdmin && (
        <>
          <CreateTaskModal
            open={createTaskOpen}
            initialStatus={createTaskStatus}
            projects={projects}
            users={users}
            onClose={() => setCreateTaskOpen(false)}
            onCreated={async () => {
              await refreshWorkspaceData();
              showToast("New task created and assigned.");
            }}
          />
          <CreateProjectModal
            open={createProjectOpen}
            onClose={() => setCreateProjectOpen(false)}
            onCreated={async () => {
              await refreshWorkspaceData();
              showToast("Project created.");
            }}
          />
        </>
      )}
    </div>
  );
}
