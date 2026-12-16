import { NextResponse } from "next/server";
import { Priority, TaskStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { STATUS_LABELS, type TaskStatusValue } from "@/lib/constants";
import { checkDailyTaskCap } from "@/lib/taskLimits";

const VALID_STATUSES = new Set<string>(Object.values(TaskStatus));
const VALID_PRIORITIES = new Set<string>(Object.values(Priority));

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const task = await prisma.task.findUnique({
    where: { id },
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
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              role: true,
              avatarColor: true,
              jobTitle: true,
            },
          },
        },
      },
      activities: {
        orderBy: { createdAt: "desc" },
        take: 15,
        include: {
          actor: { select: { id: true, name: true, avatarColor: true } },
        },
      },
      attachments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          url: true,
          resourceType: true,
          taskId: true,
          uploadedById: true,
          createdAt: true,
          uploadedBy: {
            select: {
              id: true,
              name: true,
              role: true,
              avatarColor: true,
            },
          },
        },
      },
    },
  });

  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && task.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only view tasks assigned to you." },
      { status: 403 }
    );
  }

  return NextResponse.json({ task });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  // Members can ONLY move/update status on tasks assigned to them
  if (user.role !== "ADMIN" && existing.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only update your own assigned tasks." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();

    if (user.role !== "ADMIN") {
      // Check if member tried to alter admin-only fields
      const adminOnlyAttempt =
        body.title !== undefined ||
        body.description !== undefined ||
        body.assigneeId !== undefined ||
        body.priority !== undefined ||
        body.storyPoints !== undefined ||
        body.dueDate !== undefined ||
        body.projectId !== undefined ||
        body.labels !== undefined;

      if (adminOnlyAttempt) {
        return NextResponse.json(
          {
            error:
              "Forbidden: only the workspace Admin can modify task definitions or assignments.",
          },
          { status: 403 }
        );
      }
    }

    const data: Prisma.TaskUpdateInput = {};
    const activityNotes: string[] = [];

    if (typeof body.status === "string" && VALID_STATUSES.has(body.status)) {
      const parsedStatus = body.status as TaskStatus;
      const nextStatus =
        parsedStatus === TaskStatus.BACKLOG ? TaskStatus.TODO : parsedStatus;
      if (nextStatus !== existing.status) {
        data.status = nextStatus;
        data.completedAt =
          nextStatus === TaskStatus.DONE ? new Date() : null;
        activityNotes.push(
          `${user.name} moved ${existing.issueKey} from ${
            STATUS_LABELS[existing.status as TaskStatusValue]
          } to ${STATUS_LABELS[nextStatus as TaskStatusValue]}.`
        );
      }
    }

    if (typeof body.position === "number" && Number.isInteger(body.position)) {
      data.position = body.position;
    }

    if (user.role === "ADMIN") {
      if (typeof body.title === "string" && body.title.trim().length >= 3) {
        data.title = body.title.trim();
      }
      if (typeof body.description === "string") {
        data.description = body.description.trim();
      }
      if (
        typeof body.priority === "string" &&
        VALID_PRIORITIES.has(body.priority)
      ) {
        data.priority = body.priority as Priority;
      }
      if (
        typeof body.storyPoints === "number" &&
        Number.isInteger(body.storyPoints) &&
        body.storyPoints >= 1 &&
        body.storyPoints <= 21
      ) {
        data.storyPoints = body.storyPoints;
      }
      if (Array.isArray(body.labels)) {
        data.labels = body.labels
          .filter((l: unknown): l is string => typeof l === "string")
          .map((l: string) => l.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 6);
      }
      if (body.dueDate === null || body.dueDate === "") {
        data.dueDate = null;
      } else if (typeof body.dueDate === "string") {
        const parsed = new Date(body.dueDate);
        if (!Number.isNaN(parsed.getTime())) {
          data.dueDate = parsed;
        }
      }
      if (
        typeof body.assigneeId === "string" &&
        body.assigneeId !== existing.assigneeId
      ) {
        const newAssignee = await prisma.user.findUnique({
          where: { id: body.assigneeId },
        });
        if (!newAssignee) {
          return NextResponse.json(
            { error: "Assignee not found." },
            { status: 404 }
          );
        }
        data.assignee = { connect: { id: newAssignee.id } };
        activityNotes.push(
          `${user.name} reassigned ${existing.issueKey} to ${newAssignee.name}.`
        );
      }
      if (
        typeof body.projectId === "string" &&
        body.projectId !== existing.projectId
      ) {
        data.project = { connect: { id: body.projectId } };
      }

      // Enforce daily max cap when assignee or dueDate changes
      const targetAssigneeId =
        typeof body.assigneeId === "string" ? body.assigneeId : existing.assigneeId;
      const targetDueDate =
        data.dueDate !== undefined
          ? (data.dueDate as Date | null)
          : existing.dueDate;
      if (
        targetAssigneeId !== existing.assigneeId ||
        data.dueDate !== undefined
      ) {
        const capCheck = await checkDailyTaskCap({
          assigneeId: targetAssigneeId,
          targetDate: targetDueDate ?? existing.createdAt,
          excludeTaskId: existing.id,
        });
        if (!capCheck.allowed) {
          return NextResponse.json(
            {
              error: `Daily task cap reached: assignee already has ${capCheck.count} tasks on that date (maximum ${capCheck.max} per day).`,
            },
            { status: 400 }
          );
        }
      }
    }

    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...data,
        ...(activityNotes.length > 0
          ? {
              activities: {
                create: activityNotes.map((details) => ({
                  action: "UPDATED",
                  details,
                  actorId: user.id,
                })),
              },
            }
          : {}),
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

    return NextResponse.json({ task: updated });
  } catch (error) {
    console.error("Update task error:", error);
    return NextResponse.json(
      { error: "Failed to update task." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden: only the workspace Admin can delete tasks." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
