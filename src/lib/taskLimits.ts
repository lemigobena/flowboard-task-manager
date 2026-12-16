import { prisma } from "@/lib/prisma";
import { DAILY_MAX_TASKS, DAILY_MIN_TASKS } from "@/lib/constants";

export function getDayBounds(target: Date): { start: Date; end: Date } {
  const start = new Date(target);
  start.setHours(0, 0, 0, 0);
  const end = new Date(target);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export async function checkDailyTaskCap(params: {
  assigneeId: string;
  targetDate: Date;
  excludeTaskId?: string;
}): Promise<{
  count: number;
  allowed: boolean;
  min: number;
  max: number;
}> {
  const { start, end } = getDayBounds(params.targetDate);

  const count = await prisma.task.count({
    where: {
      assigneeId: params.assigneeId,
      ...(params.excludeTaskId ? { id: { not: params.excludeTaskId } } : {}),
      OR: [
        { dueDate: { gte: start, lte: end } },
        { dueDate: null, createdAt: { gte: start, lte: end } },
      ],
    },
  });

  return {
    count,
    allowed: count < DAILY_MAX_TASKS,
    min: DAILY_MIN_TASKS,
    max: DAILY_MAX_TASKS,
  };
}
