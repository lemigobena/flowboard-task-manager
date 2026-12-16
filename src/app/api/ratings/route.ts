import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

function parseScore(val: unknown): number | null {
  if (typeof val !== "number" || !Number.isInteger(val)) return null;
  if (val < 1 || val > 5) return null;
  return val;
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const targetUserId = searchParams.get("userId");

  const where =
    user.role === "ADMIN"
      ? targetUserId
        ? { userId: targetUserId }
        : {}
      : { userId: user.id };

  const ratings = await prisma.userRating.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: { id: true, name: true, jobTitle: true, avatarColor: true },
      },
      ratedBy: {
        select: { id: true, name: true },
      },
    },
  });

  return NextResponse.json({ ratings });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Forbidden: only the workspace Admin can rate team members." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const userId = typeof body.userId === "string" ? body.userId : "";
    const score = parseScore(body.score);
    const qualityScore = parseScore(body.qualityScore) ?? score;
    const timelinessScore = parseScore(body.timelinessScore) ?? score;
    const communicationScore = parseScore(body.communicationScore) ?? score;
    const period =
      typeof body.period === "string" && body.period.trim()
        ? body.period.trim()
        : "Current Sprint";
    const feedback =
      typeof body.feedback === "string" ? body.feedback.trim() : "";

    if (!userId) {
      return NextResponse.json(
        { error: "Target user is required." },
        { status: 400 }
      );
    }
    if (!score || !qualityScore || !timelinessScore || !communicationScore) {
      return NextResponse.json(
        { error: "All scores must be integers from 1 to 5." },
        { status: 400 }
      );
    }
    if (!feedback || feedback.length < 5) {
      return NextResponse.json(
        { error: "Please include written performance feedback (at least 5 characters)." },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (target.id === user.id) {
      return NextResponse.json(
        { error: "Admin cannot rate their own account." },
        { status: 400 }
      );
    }

    const [rating] = await Promise.all([
      prisma.userRating.create({
        data: {
          userId: target.id,
          ratedById: user.id,
          score,
          qualityScore,
          timelinessScore,
          communicationScore,
          period,
          feedback,
        },
        include: {
          user: {
            select: { id: true, name: true, jobTitle: true, avatarColor: true },
          },
          ratedBy: { select: { id: true, name: true } },
        },
      }),
      prisma.activityLog.create({
        data: {
          action: "RATED",
          details: `${user.name} rated ${target.name} (${score}/5) for ${period}.`,
          actorId: user.id,
        },
      }),
    ]);

    return NextResponse.json({ rating }, { status: 201 });
  } catch (error) {
    console.error("Create rating error:", error);
    return NextResponse.json(
      { error: "Failed to submit rating." },
      { status: 500 }
    );
  }
}
