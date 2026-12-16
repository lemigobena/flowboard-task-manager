import https from "node:https";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { deleteFromCloudinary } from "@/lib/cloudinary";

const SAFE_INLINE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "application/json",
]);

function fetchUrlBufferIPv4(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { family: 4, timeout: 15000 }, (res) => {
      if (
        res.statusCode &&
        res.statusCode >= 300 &&
        res.statusCode < 400 &&
        res.headers.location
      ) {
        fetchUrlBufferIPv4(res.headers.location).then(resolve).catch(reject);
        return;
      }
      if (!res.statusCode || res.statusCode >= 400) {
        reject(new Error(`Upstream status ${res.statusCode ?? 502}`));
        return;
      }
      const chunks: Buffer[] = [];
      res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", reject);
    });
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy(new Error("Upstream request timed out"));
    });
  });
}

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

  try {
    const buffer = await fetchUrlBufferIPv4(attachment.url);
    const canInline =
      !forceDownload && SAFE_INLINE_TYPES.has(attachment.mimeType);
    const disposition = canInline ? "inline" : "attachment";
    const encodedName = encodeURIComponent(attachment.fileName);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": attachment.mimeType || "application/octet-stream",
        "Content-Length": String(buffer.length),
        "Content-Disposition": `${disposition}; filename="${attachment.fileName.replace(/"/g, "")}"; filename*=UTF-8''${encodedName}`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (error) {
    console.error("Cloudinary proxy error:", error);
    return NextResponse.json(
      { error: "Failed to fetch file from Cloudinary." },
      { status: 500 }
    );
  }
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

  if (user.role !== "ADMIN" && attachment.uploadedById !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: only the Admin or the uploader can delete this file." },
      { status: 403 }
    );
  }

  try {
    await deleteFromCloudinary(attachment.publicId, attachment.resourceType);
  } catch (err) {
    console.warn("Cloudinary delete warning:", err);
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
