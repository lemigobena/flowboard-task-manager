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
  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the workspace Admin can add subtasks." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  const body = await request.json();
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) {
    return NextResponse.json(
      { error: "Subtask title is required." },
      { status: 400 }
    );
  }

  const subtask = await prisma.subtask.create({
    data: { title, taskId: id },
  });

  return NextResponse.json({ subtask }, { status: 201 });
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
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && task.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only update subtasks on your own tasks." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const subtaskId =
    typeof body.subtaskId === "string" ? body.subtaskId : "";
  const completed = Boolean(body.completed);

  const existing = await prisma.subtask.findFirst({
    where: { id: subtaskId, taskId: id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Subtask not found." }, { status: 404 });
  }

  const subtask = await prisma.subtask.update({
    where: { id: subtaskId },
    data: { completed },
  });

  return NextResponse.json({ subtask });
}
