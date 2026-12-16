import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && task.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only comment on tasks assigned to you." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const commentText = typeof body.body === "string" ? body.body.trim() : "";
  if (!commentText) {
    return NextResponse.json(
      { error: "Comment cannot be empty." },
      { status: 400 }
    );
  }

  const [comment] = await Promise.all([
    prisma.comment.create({
      data: {
        body: commentText,
        taskId: id,
        authorId: user.id,
      },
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
    }),
    prisma.activityLog.create({
      data: {
        action: "COMMENTED",
        details: `${user.name} commented on ${task.issueKey}.`,
        taskId: id,
        actorId: user.id,
      },
    }),
  ]);

  return NextResponse.json({ comment }, { status: 201 });
}
