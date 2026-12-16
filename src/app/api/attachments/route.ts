import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  const taskId = searchParams.get("taskId");
  const q = searchParams.get("q")?.trim();

  const where: Prisma.TaskAttachmentWhereInput = {};

  if (user.role !== "ADMIN") {
    where.task = { assigneeId: user.id };
  }

  if (taskId && taskId !== "ALL") {
    where.taskId = taskId;
  }

  if (projectId && projectId !== "ALL") {
    where.task = {
      ...(where.task as Prisma.TaskWhereInput | undefined),
      projectId,
    };
  }

  if (q) {
    where.OR = [
      { fileName: { contains: q, mode: "insensitive" } },
      { task: { issueKey: { contains: q, mode: "insensitive" } } },
      { task: { title: { contains: q, mode: "insensitive" } } },
      { uploadedBy: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const attachments = await prisma.taskAttachment.findMany({
    where,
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
      task: {
        select: {
          id: true,
          issueKey: true,
          title: true,
          status: true,
          project: {
            select: { id: true, key: true, name: true, color: true },
          },
        },
      },
      uploadedBy: {
        select: {
          id: true,
          name: true,
          role: true,
          avatarColor: true,
        },
      },
    },
  });

  return NextResponse.json({ attachments });
}
