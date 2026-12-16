import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const SAFE_INLINE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/json",
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ attachmentId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { attachmentId } = await context.params;
  const attachment = await prisma.taskAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      task: { select: { assigneeId: true } },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  if (user.role !== "ADMIN" && attachment.task.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you do not have access to this file." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const forceDownload = searchParams.get("download") === "1";

  // Never serve HTML or SVG inline from same-origin to prevent XSS
  const canInline = !forceDownload && SAFE_INLINE_TYPES.has(attachment.mimeType);
  const disposition = canInline ? "inline" : "attachment";
  const encodedName = encodeURIComponent(attachment.fileName);

  return new NextResponse(Buffer.from(attachment.data), {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType || "application/octet-stream",
      "Content-Length": String(attachment.sizeBytes),
      "Content-Disposition": `${disposition}; filename="${attachment.fileName.replace(/"/g, "")}"; filename*=UTF-8''${encodedName}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=60",
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ attachmentId: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { attachmentId } = await context.params;
  const attachment = await prisma.taskAttachment.findUnique({
    where: { id: attachmentId },
    include: {
      task: { select: { id: true, issueKey: true, assigneeId: true } },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  // Only Admin or the original uploader can delete an attachment
  if (user.role !== "ADMIN" && attachment.uploadedById !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: only the Admin or the uploader can delete this file." },
      { status: 403 }
    );
  }

  await prisma.$transaction([
    prisma.taskAttachment.delete({ where: { id: attachmentId } }),
    prisma.activityLog.create({
      data: {
        action: "DELETED_FILE",
        details: `${user.name} removed file ${attachment.fileName} from ${attachment.task.issueKey}.`,
        taskId: attachment.task.id,
        actorId: user.id,
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
