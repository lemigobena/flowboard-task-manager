import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "ADMIN") {
    const basicUsers = await prisma.user.findMany({
      orderBy: [{ role: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        avatarColor: true,
      },
    });
    return NextResponse.json({ users: basicUsers });
  }

  // Admin gets full performance metrics and rating summaries for every user
  const now = new Date();
  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      jobTitle: true,
      avatarColor: true,
      createdAt: true,
      assignedTasks: {
        select: {
          id: true,
          status: true,
          priority: true,
          storyPoints: true,
          dueDate: true,
          completedAt: true,
        },
      },
      ratingsReceived: {
        orderBy: { createdAt: "desc" },
        include: {
          ratedBy: { select: { id: true, name: true } },
        },
      },
    },
  });

  const enriched = users.map((u) => {
    const totalTasks = u.assignedTasks.length;
    const completedTasks = u.assignedTasks.filter(
      (t) => t.status === "DONE"
    ).length;
    const inProgressTasks = u.assignedTasks.filter(
      (t) => t.status === "IN_PROGRESS" || t.status === "IN_REVIEW"
    ).length;
    const overdueTasks = u.assignedTasks.filter(
      (t) => t.status !== "DONE" && t.dueDate && t.dueDate < now
    ).length;
    const totalPoints = u.assignedTasks.reduce(
      (sum, t) => sum + t.storyPoints,
      0
    );
    const completedPoints = u.assignedTasks
      .filter((t) => t.status === "DONE")
      .reduce((sum, t) => sum + t.storyPoints, 0);

    const completedWithDue = u.assignedTasks.filter(
      (t) => t.status === "DONE" && t.dueDate && t.completedAt
    );
    const onTimeCount = completedWithDue.filter(
      (t) => t.completedAt! <= t.dueDate!
    ).length;
    const onTimeRate =
      completedWithDue.length > 0
        ? Math.round((onTimeCount / completedWithDue.length) * 100)
        : completedTasks > 0
        ? 100
        : 0;

    const completionRate =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const ratingsCount = u.ratingsReceived.length;
    const avgScore =
      ratingsCount > 0
        ? Number(
            (
              u.ratingsReceived.reduce((s, r) => s + r.score, 0) / ratingsCount
            ).toFixed(1)
          )
        : null;
    const avgQuality =
      ratingsCount > 0
        ? Number(
            (
              u.ratingsReceived.reduce((s, r) => s + r.qualityScore, 0) /
              ratingsCount
            ).toFixed(1)
          )
        : null;
    const avgTimeliness =
      ratingsCount > 0
        ? Number(
            (
              u.ratingsReceived.reduce((s, r) => s + r.timelinessScore, 0) /
              ratingsCount
            ).toFixed(1)
          )
        : null;
    const avgCommunication =
      ratingsCount > 0
        ? Number(
            (
              u.ratingsReceived.reduce((s, r) => s + r.communicationScore, 0) /
              ratingsCount
            ).toFixed(1)
          )
        : null;

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      jobTitle: u.jobTitle,
      avatarColor: u.avatarColor,
      createdAt: u.createdAt,
      metrics: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks,
        totalPoints,
        completedPoints,
        completionRate,
        onTimeRate,
        ratingsCount,
        avgScore,
        avgQuality,
        avgTimeliness,
        avgCommunication,
      },
      ratings: u.ratingsReceived,
    };
  });

  return NextResponse.json({ users: enriched });
}
