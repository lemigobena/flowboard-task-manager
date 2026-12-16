import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: {
        select: {
          tasks:
            user.role === "ADMIN" ? true : { where: { assigneeId: user.id } },
        },
      },
    },
  });

  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only the workspace Admin can create projects." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const rawKey = typeof body.key === "string" ? body.key.trim().toUpperCase() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const color =
      typeof body.color === "string" && /^#[0-9a-fA-F]{6}$/.test(body.color)
        ? body.color
        : "#6366f1";

    if (!/^[A-Z0-9]{2,8}$/.test(rawKey)) {
      return NextResponse.json(
        { error: "Project key must be 2–8 uppercase letters or digits (e.g. API)." },
        { status: 400 }
      );
    }

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Project name must be at least 2 characters." },
        { status: 400 }
      );
    }

    const exists = await prisma.project.findUnique({ where: { key: rawKey } });
    if (exists) {
      return NextResponse.json(
        { error: `Project key "${rawKey}" already exists.` },
        { status: 409 }
      );
    }

    const project = await prisma.project.create({
      data: {
        key: rawKey,
        name,
        description,
        color,
        createdById: user.id,
      },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error("Create project error:", error);
    return NextResponse.json(
      { error: "Failed to create project." },
      { status: 500 }
    );
  }
}
