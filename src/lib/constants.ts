export const TASK_STATUSES = [
  { id: "BACKLOG", label: "Backlog", shortLabel: "Backlog" },
  { id: "TODO", label: "To Do", shortLabel: "To Do" },
  { id: "IN_PROGRESS", label: "In Progress", shortLabel: "In Progress" },
  { id: "IN_REVIEW", label: "In Review", shortLabel: "Review" },
  { id: "DONE", label: "Done", shortLabel: "Done" },
] as const;

export type TaskStatusValue = (typeof TASK_STATUSES)[number]["id"];

export const TASK_PRIORITIES = [
  { id: "URGENT", label: "Urgent", weight: 4 },
  { id: "HIGH", label: "High", weight: 3 },
  { id: "MEDIUM", label: "Medium", weight: 2 },
  { id: "LOW", label: "Low", weight: 1 },
] as const;

export type PriorityValue = (typeof TASK_PRIORITIES)[number]["id"];

export const STATUS_LABELS: Record<TaskStatusValue, string> = {
  BACKLOG: "Backlog",
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  IN_REVIEW: "In Review",
  DONE: "Done",
};

export const PRIORITY_LABELS: Record<PriorityValue, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const DAILY_MIN_TASKS = 2;
export const DAILY_MAX_TASKS = 5;

export const AVATAR_COLORS = [
  "#6366f1",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#14b8a6",
];
