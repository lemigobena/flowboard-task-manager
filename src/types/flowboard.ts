import type { PriorityValue, TaskStatusValue } from "@/lib/constants";

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MEMBER";
  jobTitle: string;
  avatarColor: string;
}

export interface ProjectSummary {
  id: string;
  key: string;
  name: string;
  description: string | null;
  color: string;
  _count?: {
    tasks: number;
  };
}

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
  taskId: string;
  createdAt: string;
}

export interface CommentItem {
  id: string;
  body: string;
  taskId: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    role: "ADMIN" | "MEMBER";
    avatarColor: string;
    jobTitle: string;
  };
}

export interface ActivityItem {
  id: string;
  action: string;
  details: string;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    avatarColor: string;
  };
}

export interface AttachmentItem {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  resourceType: string;
  taskId: string;
  uploadedById: string;
  createdAt: string;
  uploadedBy: {
    id: string;
    name: string;
    role: "ADMIN" | "MEMBER";
    avatarColor: string;
  };
  task?: {
    id: string;
    issueKey: string;
    title: string;
    status: TaskStatusValue;
    project: {
      id: string;
      key: string;
      name: string;
      color: string;
    };
  };
}

export interface TaskItem {
  id: string;
  issueKey: string;
  title: string;
  description: string;
  status: TaskStatusValue;
  priority: PriorityValue;
  storyPoints: number;
  labels: string[];
  position: number;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  projectId: string;
  assigneeId: string;
  createdById: string;
  project: {
    id: string;
    key: string;
    name: string;
    color: string;
  };
  assignee: UserSummary;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  subtasks: SubtaskItem[];
  _count?: {
    comments: number;
    attachments?: number;
  };
  comments?: CommentItem[];
  activities?: ActivityItem[];
  attachments?: AttachmentItem[];
}

export interface RatingItem {
  id: string;
  userId: string;
  ratedById: string;
  score: number;
  qualityScore: number;
  timelinessScore: number;
  communicationScore: number;
  period: string;
  feedback: string;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    jobTitle: string;
    avatarColor: string;
  };
  ratedBy: {
    id: string;
    name: string;
  };
}

export interface AdminUserMetrics extends UserSummary {
  createdAt: string;
  metrics: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    totalPoints: number;
    completedPoints: number;
    completionRate: number;
    onTimeRate: number;
    ratingsCount: number;
    avgScore: number | null;
    avgQuality: number | null;
    avgTimeliness: number | null;
    avgCommunication: number | null;
  };
  ratings: RatingItem[];
}

export interface AnalyticsResponse {
  personal: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    overdueCount: number;
    completionRate: number;
    onTimeRate: number;
    totalPoints: number;
    completedPoints: number;
    totalSubtasks: number;
    completedSubtasks: number;
    statusBreakdown: {
      status: TaskStatusValue;
      label: string;
      count: number;
      points: number;
    }[];
    priorityBreakdown: {
      priority: PriorityValue;
      label: string;
      count: number;
      doneCount: number;
    }[];
    projectBreakdown: {
      id: string;
      key: string;
      name: string;
      color: string;
      total: number;
      done: number;
    }[];
    weeklyVelocity: {
      label: string;
      completedTasks: number;
      storyPoints: number;
    }[];
    overdueTasks: {
      id: string;
      issueKey: string;
      title: string;
      priority: PriorityValue;
      status: TaskStatusValue;
      dueDate: string | null;
      project: { id: string; key: string; name: string; color: string };
    }[];
    upcomingTasks: {
      id: string;
      issueKey: string;
      title: string;
      priority: PriorityValue;
      status: TaskStatusValue;
      dueDate: string | null;
      project: { id: string; key: string; name: string; color: string };
    }[];
    ratings: {
      count: number;
      avgScore: number | null;
      avgQuality: number | null;
      avgTimeliness: number | null;
      avgCommunication: number | null;
      items: RatingItem[];
    };
  };
  team: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    overdueTasks: number;
    totalPoints: number;
    completedPoints: number;
    avgTeamRating: number | null;
    statusBreakdown: { status: TaskStatusValue; label: string; count: number }[];
    priorityBreakdown: {
      priority: PriorityValue;
      label: string;
      count: number;
      doneCount: number;
    }[];
    projectBreakdown: {
      id: string;
      key: string;
      name: string;
      color: string;
      total: number;
      done: number;
    }[];
    weeklyVelocity: {
      label: string;
      completedTasks: number;
      storyPoints: number;
    }[];
  } | null;
}
