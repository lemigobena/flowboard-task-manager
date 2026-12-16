import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/constants";

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  d.setDate(diff);
  return d;
}

function formatWeekLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const in7Days = new Date(now);
  in7Days.setDate(in7Days.getDate() + 7);

  // Personal tasks (assigned to current user)
  const myTasks = await prisma.task.findMany({
    where: { assigneeId: user.id },
    include: {
      project: { select: { id: true, key: true, name: true, color: true } },
      subtasks: true,
    },
    orderBy: { dueDate: "asc" },
  });

  const myRatings = await prisma.userRating.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      ratedBy: { select: { id: true, name: true } },
    },
  });

  const totalTasks = myTasks.length;
  const completedTasksList = myTasks.filter((t) => t.status === "DONE");
  const completedTasks = completedTasksList.length;
  const inProgressTasks = myTasks.filter(
    (t) => t.status === "IN_PROGRESS" || t.status === "IN_REVIEW"
  ).length;
  const overdueList = myTasks.filter(
    (t) => t.status !== "DONE" && t.dueDate && t.dueDate < now
  );
  const upcomingList = myTasks.filter(
    (t) =>
      t.status !== "DONE" &&
      t.dueDate &&
      t.dueDate >= now &&
      t.dueDate <= in7Days
  );

  const totalPoints = myTasks.reduce((s, t) => s + t.storyPoints, 0);
  const completedPoints = completedTasksList.reduce(
    (s, t) => s + t.storyPoints,
    0
  );

  const completionRate =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const completedWithDue = completedTasksList.filter(
    (t) => t.dueDate && t.completedAt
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

  // Status breakdown
  const statusBreakdown = TASK_STATUSES.map((s) => {
    const matches = myTasks.filter((t) =>
      s.id === "TODO"
        ? t.status === "TODO" || t.status === "BACKLOG"
        : t.status === s.id
    );
    return {
      status: s.id,
      label: s.label,
      count: matches.length,
      points: matches.reduce((sum, t) => sum + t.storyPoints, 0),
    };
  });

  // Priority breakdown
  const priorityBreakdown = TASK_PRIORITIES.map((p) => {
    const matches = myTasks.filter((t) => t.priority === p.id);
    const doneCount = matches.filter((t) => t.status === "DONE").length;
    return {
      priority: p.id,
      label: p.label,
      count: matches.length,
      doneCount,
    };
  });

  // Project breakdown
  const projectMap = new Map<
    string,
    {
      id: string;
      key: string;
      name: string;
      color: string;
      total: number;
      done: number;
    }
  >();
  for (const t of myTasks) {
    const existing = projectMap.get(t.project.id) ?? {
      id: t.project.id,
      key: t.project.key,
      name: t.project.name,
      color: t.project.color,
      total: 0,
      done: 0,
    };
    existing.total += 1;
    if (t.status === "DONE") existing.done += 1;
    projectMap.set(t.project.id, existing);
  }

  // 6-week velocity trend
  const currentWeekStart = startOfWeek(now);
  const weeklyVelocity: {
    label: string;
    completedTasks: number;
    storyPoints: number;
  }[] = [];

  for (let i = 5; i >= 0; i--) {
    const weekStart = new Date(currentWeekStart);
    weekStart.setDate(weekStart.getDate() - i * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const completedInWeek = completedTasksList.filter((t) => {
      const ref = t.completedAt ?? t.updatedAt;
      return ref >= weekStart && ref < weekEnd;
    });

    weeklyVelocity.push({
      label: formatWeekLabel(weekStart),
      completedTasks: completedInWeek.length,
      storyPoints: completedInWeek.reduce((s, t) => s + t.storyPoints, 0),
    });
  }

  // Ratings summary
  const ratingsCount = myRatings.length;
  const avgRating =
    ratingsCount > 0
      ? Number(
          (
            myRatings.reduce((s, r) => s + r.score, 0) / ratingsCount
          ).toFixed(1)
        )
      : null;
  const avgQuality =
    ratingsCount > 0
      ? Number(
          (
            myRatings.reduce((s, r) => s + r.qualityScore, 0) / ratingsCount
          ).toFixed(1)
        )
      : null;
  const avgTimeliness =
    ratingsCount > 0
      ? Number(
          (
            myRatings.reduce((s, r) => s + r.timelinessScore, 0) / ratingsCount
          ).toFixed(1)
        )
      : null;
  const avgCommunication =
    ratingsCount > 0
      ? Number(
          (
            myRatings.reduce((s, r) => s + r.communicationScore, 0) /
            ratingsCount
          ).toFixed(1)
        )
      : null;

  // Subtasks progress
  const totalSubtasks = myTasks.reduce((s, t) => s + t.subtasks.length, 0);
  const completedSubtasks = myTasks.reduce(
    (s, t) => s + t.subtasks.filter((st) => st.completed).length,
    0
  );

  // Team analytics for Admin
  let teamAnalytics = null;
  if (user.role === "ADMIN") {
    const allTasks = await prisma.task.findMany({
      include: {
        project: { select: { id: true, key: true, name: true, color: true } },
        assignee: {
          select: { id: true, name: true, jobTitle: true, avatarColor: true },
        },
      },
    });
    const allRatings = await prisma.userRating.findMany();

    const teamTotal = allTasks.length;
    const teamDone = allTasks.filter((t) => t.status === "DONE").length;
    const teamOverdue = allTasks.filter(
      (t) => t.status !== "DONE" && t.dueDate && t.dueDate < now
    ).length;
    const teamPointsTotal = allTasks.reduce((s, t) => s + t.storyPoints, 0);
    const teamPointsDone = allTasks
      .filter((t) => t.status === "DONE")
      .reduce((s, t) => s + t.storyPoints, 0);
    const teamAvgRating =
      allRatings.length > 0
        ? Number(
            (
              allRatings.reduce((s, r) => s + r.score, 0) / allRatings.length
            ).toFixed(1)
          )
        : null;

    const teamStatusBreakdown = TASK_STATUSES.map((s) => ({
      status: s.id,
      label: s.label,
      count: allTasks.filter((t) =>
        s.id === "TODO"
          ? t.status === "TODO" || t.status === "BACKLOG"
          : t.status === s.id
      ).length,
    }));

    const teamPriorityBreakdown = TASK_PRIORITIES.map((p) => ({
      priority: p.id,
      label: p.label,
      count: allTasks.filter((t) => t.priority === p.id).length,
      doneCount: allTasks.filter(
        (t) => t.priority === p.id && t.status === "DONE"
      ).length,
    }));

    const teamWeeklyVelocity: {
      label: string;
      completedTasks: number;
      storyPoints: number;
    }[] = [];

    const teamProjectMap = new Map<
      string,
      {
        id: string;
        key: string;
        name: string;
        color: string;
        total: number;
        done: number;
      }
    >();
    for (const t of allTasks) {
      const existing = teamProjectMap.get(t.project.id) ?? {
        id: t.project.id,
        key: t.project.key,
        name: t.project.name,
        color: t.project.color,
        total: 0,
        done: 0,
      };
      existing.total += 1;
      if (t.status === "DONE") existing.done += 1;
      teamProjectMap.set(t.project.id, existing);
    }

    for (let i = 5; i >= 0; i--) {
      const weekStart = new Date(currentWeekStart);
      weekStart.setDate(weekStart.getDate() - i * 7);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      const doneInWeek = allTasks.filter((t) => {
        if (t.status !== "DONE") return false;
        const ref = t.completedAt ?? t.updatedAt;
        return ref >= weekStart && ref < weekEnd;
      });
      teamWeeklyVelocity.push({
        label: formatWeekLabel(weekStart),
        completedTasks: doneInWeek.length,
        storyPoints: doneInWeek.reduce((s, t) => s + t.storyPoints, 0),
      });
    }

    teamAnalytics = {
      totalTasks: teamTotal,
      completedTasks: teamDone,
      completionRate:
        teamTotal > 0 ? Math.round((teamDone / teamTotal) * 100) : 0,
      overdueTasks: teamOverdue,
      totalPoints: teamPointsTotal,
      completedPoints: teamPointsDone,
      avgTeamRating: teamAvgRating,
      statusBreakdown: teamStatusBreakdown,
      priorityBreakdown: teamPriorityBreakdown,
      projectBreakdown: Array.from(teamProjectMap.values()),
      weeklyVelocity: teamWeeklyVelocity,
    };
  }

  return NextResponse.json({
    personal: {
      totalTasks,
      completedTasks,
      inProgressTasks,
      overdueCount: overdueList.length,
      completionRate,
      onTimeRate,
      totalPoints,
      completedPoints,
      totalSubtasks,
      completedSubtasks,
      statusBreakdown,
      priorityBreakdown,
      projectBreakdown: Array.from(projectMap.values()),
      weeklyVelocity,
      overdueTasks: overdueList.map((t) => ({
        id: t.id,
        issueKey: t.issueKey,
        title: t.title,
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate,
        project: t.project,
      })),
      upcomingTasks: upcomingList.map((t) => ({
        id: t.id,
        issueKey: t.issueKey,
        title: t.title,
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate,
        project: t.project,
      })),
      ratings: {
        count: ratingsCount,
        avgScore: avgRating,
        avgQuality,
        avgTimeliness,
        avgCommunication,
        items: myRatings,
      },
    },
    team: teamAnalytics,
  });
}
