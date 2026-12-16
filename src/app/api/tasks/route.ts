import { NextResponse } from "next/server";
import { Priority, TaskStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { checkDailyTaskCap } from "@/lib/taskLimits";

const VALID_STATUSES = new Set<string>(Object.values(TaskStatus));
const VALID_PRIORITIES = new Set<string>(Object.values(Priority));

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const assigneeId = searchParams.get("assigneeId");
  const q = searchParams.get("q")?.trim();

  const where: Prisma.TaskWhereInput = {};

  // Strict RBAC: Regular members ONLY ever see tasks assigned to them.
  if (user.role !== "ADMIN") {
    where.assigneeId = user.id;
  } else if (assigneeId && assigneeId !== "ALL") {
    where.assigneeId = assigneeId;
  }

  if (projectId && projectId !== "ALL") {
    where.projectId = projectId;
  }
  if (status && status !== "ALL" && VALID_STATUSES.has(status)) {
    where.status = status as TaskStatus;
  }
  if (priority && priority !== "ALL" && VALID_PRIORITIES.has(priority)) {
    where.priority = priority as Priority;
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { issueKey: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const tasks = await prisma.task.findMany({
    where,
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
  });

  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only the single workspace Admin can write/create tasks
  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden: only the workspace Admin can write or assign tasks." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const projectId =
      typeof body.projectId === "string" ? body.projectId : "";
    const assigneeId =
      typeof body.assigneeId === "string" ? body.assigneeId : "";
    const rawStatus =
      typeof body.status === "string" && VALID_STATUSES.has(body.status)
        ? (body.status as TaskStatus)
        : TaskStatus.TODO;
    const status =
      rawStatus === TaskStatus.BACKLOG ? TaskStatus.TODO : rawStatus;
    const priority =
      typeof body.priority === "string" && VALID_PRIORITIES.has(body.priority)
        ? (body.priority as Priority)
        : Priority.MEDIUM;
    const storyPoints =
      typeof body.storyPoints === "number" &&
      Number.isInteger(body.storyPoints) &&
      body.storyPoints >= 1 &&
      body.storyPoints <= 21
        ? body.storyPoints
        : 3;
    const labels = Array.isArray(body.labels)
      ? body.labels
          .filter((l: unknown): l is string => typeof l === "string")
          .map((l: string) => l.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 6)
      : [];
    const dueDate =
      typeof body.dueDate === "string" && body.dueDate
        ? new Date(body.dueDate)
        : null;
    const subtasks = Array.isArray(body.subtasks)
      ? body.subtasks
          .filter((s: unknown): s is string => typeof s === "string")
          .map((s: string) => s.trim())
          .filter(Boolean)
      : [];

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: "Task title must be at least 3 characters." },
        { status: 400 }
      );
    }

    if (!projectId || !assigneeId) {
      return NextResponse.json(
        { error: "Project and assignee are required." },
        { status: 400 }
      );
    }

    const [project, assignee] = await Promise.all([
      prisma.project.findUnique({ where: { id: projectId } }),
      prisma.user.findUnique({ where: { id: assigneeId } }),
    ]);

    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    if (!assignee) {
      return NextResponse.json({ error: "Assignee not found." }, { status: 404 });
    }

    const scheduledDate =
      dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : new Date();
    const capCheck = await checkDailyTaskCap({
      assigneeId,
      targetDate: scheduledDate,
    });
    if (!capCheck.allowed) {
      return NextResponse.json(
        {
          error: `Daily task cap reached: ${assignee.name} already has ${capCheck.count} tasks on ${scheduledDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })} (maximum ${capCheck.max} per day, minimum ${capCheck.min}).`,
        },
        { status: 400 }
      );
    }

    // Generate next issueKey like CORE-107
    const existingTasks = await prisma.task.findMany({
      where: { projectId },
      select: { issueKey: true },
    });
    let maxNum = 100;
    for (const t of existingTasks) {
      const parts = t.issueKey.split("-");
      const num = parseInt(parts[1] ?? "0", 10);
      if (!Number.isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
    const issueKey = `${project.key}-${maxNum + 1}`;
    const countInCol = await prisma.task.count({ where: { status } });

    const task = await prisma.task.create({
      data: {
        issueKey,
        title,
        description: description || "No additional description provided.",
        status,
        priority,
        storyPoints,
        labels,
        position: countInCol,
        dueDate: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate : null,
        completedAt: status === TaskStatus.DONE ? new Date() : null,
        projectId,
        assigneeId,
        createdById: user.id,
        subtasks: {
          create: subtasks.map((stTitle: string) => ({
            title: stTitle,
            completed: false,
          })),
        },
        activities: {
          create: {
            action: "CREATED",
            details: `${user.name} created ${issueKey} and assigned it to ${assignee.name}.`,
            actorId: user.id,
          },
        },
      },
      include: {
        project: { select: { id: true, key: true, name: true, color: true } },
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
        createdBy: { select: { id: true, name: true, email: true } },
        subtasks: { orderBy: { createdAt: "asc" } },
        _count: { select: { comments: true, attachments: true } },
      },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("Create task error:", error);
    return NextResponse.json(
      { error: "Failed to create task." },
      { status: 500 }
    );
  }
}
