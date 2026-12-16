import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { uploadBufferToCloudinary } from "@/lib/cloudinary";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per file
const MAX_FILES_PER_REQUEST = 10;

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

  // Admin or the task's assignee may upload files to the task
  if (user.role !== "ADMIN" && task.assigneeId !== user.id) {
    return NextResponse.json(
      { error: "Forbidden: you can only upload files to your assigned tasks." },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const rawEntries = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ];
    const files = rawEntries.filter(
      (entry): entry is File => entry instanceof File && entry.size > 0
    );

    if (files.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one non-empty file to upload." },
        { status: 400 }
      );
    }

    if (files.length > MAX_FILES_PER_REQUEST) {
      return NextResponse.json(
        { error: `You can upload at most ${MAX_FILES_PER_REQUEST} files at once.` },
        { status: 400 }
      );
    }

    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            error: `File "${file.name}" exceeds the 10 MB limit.`,
          },
          { status: 400 }
        );
      }
    }

    const createdAttachments = [];
    for (const file of files) {
      const safeName =
        path.basename(file.name).replace(/[\r\n]/g, "").slice(0, 180) ||
        "attachment";
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploaded = await uploadBufferToCloudinary(buffer, {
        fileName: safeName,
        folder: `flowboard/${task.issueKey}`,
      });

      const attachment = await prisma.taskAttachment.create({
        data: {
          fileName: safeName,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: buffer.length || uploaded.bytes,
          url: uploaded.secureUrl,
          publicId: uploaded.publicId,
          resourceType: uploaded.resourceType,
          taskId: task.id,
          uploadedById: user.id,
        },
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
      });
      createdAttachments.push(attachment);
    }

    await prisma.activityLog.create({
      data: {
        action: "UPLOADED",
        details: `${user.name} uploaded ${createdAttachments
          .map((a) => a.fileName)
          .join(", ")} to ${task.issueKey}.`,
        taskId: task.id,
        actorId: user.id,
      },
    });

    return NextResponse.json(
      { attachments: createdAttachments },
      { status: 201 }
    );
  } catch (error) {
    console.error("Cloudinary upload error:", error);
    const message =
      error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : "Failed to upload file(s) to Cloudinary.";
    return NextResponse.json(
      { error: `Cloudinary upload failed: ${message}` },
      { status: 500 }
    );
  }
}
