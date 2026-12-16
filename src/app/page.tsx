import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { AuthView } from "@/components/AuthView";
import { WorkspaceShell } from "@/components/WorkspaceShell";
import type { ProjectSummary, TaskItem, UserSummary } from "@/types/flowboard";

async function WorkspaceLoader() {
  const user = await getSessionUser();

  if (!user) {
    return <AuthView />;
  }

  const isAdmin = user.role === "ADMIN";

  const [rawProjects, rawTasks, rawUsers] = await Promise.all([
    prisma.project.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: {
            tasks: isAdmin ? true : { where: { assigneeId: user.id } },
          },
        },
      },
    }),
    prisma.task.findMany({
      where: isAdmin ? {} : { assigneeId: user.id },
      orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      include: {
        project: {
          select: { id: true, key: true, name: true, color: true },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            jobTitle: true,
            avatarColor: true,
            role: true,
          },
        },
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        subtasks: {
          orderBy: { createdAt: "asc" },
        },
        _count: {
          select: { comments: true, attachments: true },
        },
      },
    }),
    prisma.user.findMany({
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        avatarColor: true,
      },
    }),
  ]);

  const initialProjects: ProjectSummary[] = rawProjects.map((p) => ({
    id: p.id,
    key: p.key,
    name: p.name,
    description: p.description,
    color: p.color,
    _count: p._count,
  }));

  const initialTasks: TaskItem[] = rawTasks.map((t) => ({
    id: t.id,
    issueKey: t.issueKey,
    title: t.title,
    description: t.description,
    status: t.status,
    priority: t.priority,
    storyPoints: t.storyPoints,
    labels: t.labels,
    position: t.position,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    completedAt: t.completedAt ? t.completedAt.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    projectId: t.projectId,
    assigneeId: t.assigneeId,
    createdById: t.createdById,
    project: t.project,
    assignee: t.assignee as UserSummary,
    createdBy: t.createdBy,
    subtasks: t.subtasks.map((st) => ({
      id: st.id,
      title: st.title,
      completed: st.completed,
      taskId: st.taskId,
      createdAt: st.createdAt.toISOString(),
    })),
    _count: t._count,
  }));

  const currentUserSummary: UserSummary = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    jobTitle: user.jobTitle,
    avatarColor: user.avatarColor,
  };

  return (
    <WorkspaceShell
      currentUser={currentUserSummary}
      initialProjects={initialProjects}
      initialTasks={initialTasks}
      initialUsers={rawUsers as UserSummary[]}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-app)] text-sm text-[var(--text-muted)]">
          Loading FlowBoard workspace...
        </div>
      }
    >
      <WorkspaceLoader />
    </Suspense>
  );
}
