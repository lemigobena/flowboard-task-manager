import { PrismaClient, Priority, Role, TaskStatus } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log("Seeding FlowBoard database on Neon...");

  // Clean existing seed data if re-running cleanly
  await prisma.activityLog.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.userRating.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  // Single Admin (only person allowed to write/create tasks and rate users)
  const admin = await prisma.user.create({
    data: {
      name: "Lemi Gobena",
      email: "admin@flowboard.app",
      passwordHash: hashPassword("Admin@1234"),
      role: Role.ADMIN,
      jobTitle: "Engineering Lead & Workspace Admin",
      avatarColor: "#6366f1",
    },
  });

  // Team Members
  const alex = await prisma.user.create({
    data: {
      name: "Alex Rivera",
      email: "alex@flowboard.app",
      passwordHash: hashPassword("Member@1234"),
      role: Role.MEMBER,
      jobTitle: "Senior Frontend Engineer",
      avatarColor: "#0ea5e9",
    },
  });

  const maya = await prisma.user.create({
    data: {
      name: "Maya Chen",
      email: "maya@flowboard.app",
      passwordHash: hashPassword("Member@1234"),
      role: Role.MEMBER,
      jobTitle: "Backend & Infrastructure Engineer",
      avatarColor: "#10b981",
    },
  });

  const jordan = await prisma.user.create({
    data: {
      name: "Jordan Okafor",
      email: "jordan@flowboard.app",
      passwordHash: hashPassword("Member@1234"),
      role: Role.MEMBER,
      jobTitle: "Product Designer",
      avatarColor: "#f59e0b",
    },
  });

  // Projects
  const coreProject = await prisma.project.create({
    data: {
      key: "CORE",
      name: "Core Platform API",
      description: "Authentication, database reliability, rate limiting, and audit pipelines.",
      color: "#6366f1",
      createdById: admin.id,
    },
  });

  const webProject = await prisma.project.create({
    data: {
      key: "WEB",
      name: "Web Application",
      description: "Kanban workspace, personal analytics dashboard, and accessibility upgrades.",
      color: "#0ea5e9",
      createdById: admin.id,
    },
  });

  const desProject = await prisma.project.create({
    data: {
      key: "DES",
      name: "Design System v2",
      description: "Adaptive light/dark design tokens, interactive modals, and chart primitives.",
      color: "#f59e0b",
      createdById: admin.id,
    },
  });

  // Tasks — all created by the single Admin (`createdById: admin.id`)
  const taskDefinitions = [
    // Alex Rivera's tasks
    {
      issueKey: "WEB-101",
      title: "Build drag-and-drop Kanban board columns",
      description:
        "Implement smooth column transitions with keyboard fallback move menus and optimistic state synchronization with PostgreSQL.",
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      storyPoints: 5,
      labels: ["frontend", "kanban", "a11y"],
      dueDate: daysAgo(12),
      completedAt: daysAgo(14),
      createdAt: daysAgo(24),
      projectId: webProject.id,
      assigneeId: alex.id,
      subtasks: [
        { title: "Add HTML5 drag & drop handlers", completed: true },
        { title: "Add accessible 'Move to column' button menu", completed: true },
        { title: "Persist status changes via PATCH API", completed: true },
      ],
    },
    {
      issueKey: "WEB-102",
      title: "Create personal task analytics SVG charts",
      description:
        "Design responsive velocity trend, status distribution, and priority breakdown charts with semantic data table fallbacks.",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.HIGH,
      storyPoints: 5,
      labels: ["analytics", "charts", "frontend"],
      dueDate: daysFromNow(3),
      completedAt: null,
      createdAt: daysAgo(8),
      projectId: webProject.id,
      assigneeId: alex.id,
      subtasks: [
        { title: "Compute weekly velocity buckets", completed: true },
        { title: "Build accessible SVG bar chart", completed: true },
        { title: "Add keyboard focus tooltips", completed: false },
      ],
    },
    {
      issueKey: "WEB-103",
      title: "Implement native <dialog> task detail inspector",
      description:
        "Replace custom div overlays with native top-layer <dialog> using showModal(), closedby='any', and backdrop scroll containment.",
      status: TaskStatus.IN_REVIEW,
      priority: Priority.MEDIUM,
      storyPoints: 3,
      labels: ["ui", "modals", "modern-web"],
      dueDate: daysFromNow(1),
      completedAt: null,
      createdAt: daysAgo(10),
      projectId: webProject.id,
      assigneeId: alex.id,
      subtasks: [
        { title: "Migrate modal shell to <dialog>", completed: true },
        { title: "Add Safari closedby pointer fallback", completed: true },
      ],
    },
    {
      issueKey: "WEB-104",
      title: "Add sortable Jira-style task list table",
      description:
        "Build a semantic sortable table with aria-sort headers, Intl.Collator sorting, and responsive scroll container.",
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      storyPoints: 3,
      labels: ["table", "ux"],
      dueDate: daysFromNow(6),
      completedAt: null,
      createdAt: daysAgo(4),
      projectId: webProject.id,
      assigneeId: alex.id,
      subtasks: [
        { title: "Configure column sort buttons", completed: false },
        { title: "Add status live-region announcements", completed: false },
      ],
    },
    {
      issueKey: "WEB-105",
      title: "Fix mobile header overflow on 375px viewports",
      description:
        "Ensure workspace filter pills wrap cleanly with balanced alignment and no horizontal overflow on compact screens.",
      status: TaskStatus.DONE,
      priority: Priority.LOW,
      storyPoints: 2,
      labels: ["responsive", "css"],
      dueDate: daysAgo(20),
      completedAt: daysAgo(21),
      createdAt: daysAgo(28),
      projectId: webProject.id,
      assigneeId: alex.id,
      subtasks: [{ title: "Audit 375px breakpoint", completed: true }],
    },
    {
      issueKey: "WEB-106",
      title: "Audit form autofill and :user-invalid states",
      description:
        "Ensure sign-in and task forms defer validation highlights until user interaction and support password managers cleanly.",
      status: TaskStatus.DONE,
      priority: Priority.MEDIUM,
      storyPoints: 3,
      labels: ["forms", "security"],
      dueDate: daysAgo(4),
      completedAt: daysAgo(5),
      createdAt: daysAgo(15),
      projectId: webProject.id,
      assigneeId: alex.id,
      subtasks: [
        { title: "Add autocomplete attributes", completed: true },
        { title: "Style :user-invalid feedback", completed: true },
      ],
    },
    {
      issueKey: "DES-107",
      title: "Integrate light-dark() adaptive theme tokens",
      description:
        "Set color-scheme: light dark at :root and ensure 4.5:1 contrast across Kanban badges and dashboard cards.",
      status: TaskStatus.BACKLOG,
      priority: Priority.LOW,
      storyPoints: 2,
      labels: ["theming", "tokens"],
      dueDate: daysFromNow(12),
      completedAt: null,
      createdAt: daysAgo(3),
      projectId: desProject.id,
      assigneeId: alex.id,
      subtasks: [],
    },

    // Maya Chen's tasks
    {
      issueKey: "CORE-101",
      title: "Enforce single-admin task authorship policy in API",
      description:
        "Verify JWT role claims on POST/PATCH/DELETE task routes so only the single workspace Admin can create or reassign tasks.",
      status: TaskStatus.DONE,
      priority: Priority.URGENT,
      storyPoints: 5,
      labels: ["security", "rbac", "api"],
      dueDate: daysAgo(15),
      completedAt: daysAgo(16),
      createdAt: daysAgo(25),
      projectId: coreProject.id,
      assigneeId: maya.id,
      subtasks: [
        { title: "Add requireAdmin middleware helper", completed: true },
        { title: "Lock registration to MEMBER role only", completed: true },
      ],
    },
    {
      issueKey: "CORE-102",
      title: "Configure Neon pooled PostgreSQL connection & indexes",
      description:
        "Optimize Prisma connection pooling for Neon serverless Postgres and add composite indexes on assigneeId and status.",
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      storyPoints: 3,
      labels: ["database", "neon", "performance"],
      dueDate: daysAgo(7),
      completedAt: daysAgo(8),
      createdAt: daysAgo(18),
      projectId: coreProject.id,
      assigneeId: maya.id,
      subtasks: [
        { title: "Verify SSL channel binding", completed: true },
        { title: "Add query indexes", completed: true },
      ],
    },
    {
      issueKey: "CORE-103",
      title: "Build team & personal analytics aggregation endpoint",
      description:
        "Aggregate completion rate, on-time delivery ratio, weekly velocity, and rating averages directly from Postgres.",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.URGENT,
      storyPoints: 8,
      labels: ["analytics", "backend"],
      dueDate: daysAgo(1), // Intentionally 1 day overdue for realistic alert testing!
      completedAt: null,
      createdAt: daysAgo(11),
      projectId: coreProject.id,
      assigneeId: maya.id,
      subtasks: [
        { title: "Calculate on-time vs overdue tasks", completed: true },
        { title: "Group completed story points by week", completed: true },
        { title: "Add unit checks for edge cases", completed: false },
      ],
    },
    {
      issueKey: "CORE-104",
      title: "Implement Admin User Rating & Review API",
      description:
        "Create /api/ratings endpoints allowing the Admin to submit multi-dimensional performance scores and feedback per member.",
      status: TaskStatus.IN_REVIEW,
      priority: Priority.HIGH,
      storyPoints: 5,
      labels: ["ratings", "admin", "api"],
      dueDate: daysFromNow(2),
      completedAt: null,
      createdAt: daysAgo(7),
      projectId: coreProject.id,
      assigneeId: maya.id,
      subtasks: [
        { title: "Validate 1-5 score bounds", completed: true },
        { title: "Compute per-user rolling average", completed: true },
      ],
    },
    {
      issueKey: "CORE-105",
      title: "Add activity audit trail logging on task transitions",
      description:
        "Record actor, timestamp, and previous/new status whenever a member or admin moves a card across the board.",
      status: TaskStatus.TODO,
      priority: Priority.MEDIUM,
      storyPoints: 3,
      labels: ["audit", "backend"],
      dueDate: daysFromNow(5),
      completedAt: null,
      createdAt: daysAgo(5),
      projectId: coreProject.id,
      assigneeId: maya.id,
      subtasks: [],
    },
    {
      issueKey: "CORE-106",
      title: "Automated database backup verification script",
      description:
        "Create scheduled verification check for Neon branch snapshots and schema drift detection.",
      status: TaskStatus.DONE,
      priority: Priority.MEDIUM,
      storyPoints: 3,
      labels: ["devops", "neon"],
      dueDate: daysAgo(22),
      completedAt: daysAgo(20), // Completed 2 days late for realistic on-time math
      createdAt: daysAgo(30),
      projectId: coreProject.id,
      assigneeId: maya.id,
      subtasks: [{ title: "Test restore dry-run", completed: true }],
    },

    // Jordan Okafor's tasks
    {
      issueKey: "DES-101",
      title: "Design Kanban card anatomy & priority badge system",
      description:
        "Create high-contrast priority icons and badge pairings so urgency is always communicated via icon + text, never color alone.",
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      storyPoints: 3,
      labels: ["design", "a11y", "cards"],
      dueDate: daysAgo(18),
      completedAt: daysAgo(19),
      createdAt: daysAgo(26),
      projectId: desProject.id,
      assigneeId: jordan.id,
      subtasks: [
        { title: "Define 4 priority iconography tiers", completed: true },
        { title: "Verify WCAG AA contrast in light & dark", completed: true },
      ],
    },
    {
      issueKey: "DES-102",
      title: "Prototype Admin performance scorecard & star rating UI",
      description:
        "Design the team member scorecard cards and rating drawer with Quality, Timeliness, and Communication dimensions.",
      status: TaskStatus.DONE,
      priority: Priority.HIGH,
      storyPoints: 5,
      labels: ["design", "admin", "ratings"],
      dueDate: daysAgo(6),
      completedAt: daysAgo(7),
      createdAt: daysAgo(14),
      projectId: desProject.id,
      assigneeId: jordan.id,
      subtasks: [
        { title: "Sketch rating modal layout", completed: true },
        { title: "Refine star button hit targets (>=24px)", completed: true },
      ],
    },
    {
      issueKey: "DES-103",
      title: "Design Personal Analytics KPI grid & empty states",
      description:
        "Craft clean KPI summary cards, empty-state illustrations, and readable chart legends for individual contributors.",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.MEDIUM,
      storyPoints: 5,
      labels: ["design", "dashboard"],
      dueDate: daysFromNow(4),
      completedAt: null,
      createdAt: daysAgo(6),
      projectId: desProject.id,
      assigneeId: jordan.id,
      subtasks: [
        { title: "Finalize KPI card hierarchy", completed: true },
        { title: "Review chart colorblind-safe palette", completed: false },
      ],
    },
    {
      issueKey: "DES-104",
      title: "Create onboarding illustration & role policy banner",
      description:
        "Design clear visual indicator explaining that only the Lead Admin authors tasks while members execute and track velocity.",
      status: TaskStatus.TODO,
      priority: Priority.LOW,
      storyPoints: 2,
      labels: ["design", "onboarding"],
      dueDate: daysFromNow(9),
      completedAt: null,
      createdAt: daysAgo(2),
      projectId: desProject.id,
      assigneeId: jordan.id,
      subtasks: [],
    },
    {
      issueKey: "DES-105",
      title: "Standardize workspace sidebar navigation icons",
      description:
        "Align Lucide stroke weights and active-route indicators across Board, List, Analytics, and Admin views.",
      status: TaskStatus.BACKLOG,
      priority: Priority.LOW,
      storyPoints: 2,
      labels: ["design-system", "icons"],
      dueDate: daysFromNow(14),
      completedAt: null,
      createdAt: daysAgo(1),
      projectId: desProject.id,
      assigneeId: jordan.id,
      subtasks: [],
    },
  ];

  const createdTasks: { id: string; issueKey: string; assigneeId: string }[] = [];

  for (let i = 0; i < taskDefinitions.length; i++) {
    const def = taskDefinitions[i];
    const task = await prisma.task.create({
      data: {
        issueKey: def.issueKey,
        title: def.title,
        description: def.description,
        status: def.status,
        priority: def.priority,
        storyPoints: def.storyPoints,
        labels: def.labels,
        position: i,
        dueDate: def.dueDate,
        completedAt: def.completedAt,
        createdAt: def.createdAt,
        projectId: def.projectId,
        assigneeId: def.assigneeId,
        createdById: admin.id,
        subtasks: {
          create: def.subtasks,
        },
      },
    });
    createdTasks.push({ id: task.id, issueKey: task.issueKey, assigneeId: task.assigneeId });
  }

  // Add realistic comments
  const web102 = createdTasks.find((t) => t.issueKey === "WEB-102");
  const core103 = createdTasks.find((t) => t.issueKey === "CORE-103");
  const web103 = createdTasks.find((t) => t.issueKey === "WEB-103");

  if (web102) {
    await prisma.comment.createMany({
      data: [
        {
          taskId: web102.id,
          authorId: admin.id,
          body: "Make sure the weekly velocity chart includes both task count and story points so members can inspect their momentum clearly.",
          createdAt: daysAgo(5),
        },
        {
          taskId: web102.id,
          authorId: alex.id,
          body: "Done! Added interactive SVG bars with accessible labels and an adjacent summary breakdown.",
          createdAt: daysAgo(2),
        },
      ],
    });
  }

  if (core103) {
    await prisma.comment.create({
      data: {
        taskId: core103.id,
        authorId: maya.id,
        body: "Aggregation endpoint is wired up to Neon Postgres; finishing final edge-case validation for zero-task new members.",
        createdAt: daysAgo(1),
      },
    });
  }

  if (web103) {
    await prisma.comment.create({
      data: {
        taskId: web103.id,
        authorId: alex.id,
        body: "Ready for review—tested Esc key, light-dismiss backdrop click, and focus restoration.",
        createdAt: daysAgo(1),
      },
    });
  }

  // Admin Ratings for Team Members
  await prisma.userRating.createMany({
    data: [
      {
        userId: alex.id,
        ratedById: admin.id,
        score: 5,
        qualityScore: 5,
        timelinessScore: 5,
        communicationScore: 5,
        period: "Sprint 11",
        feedback:
          "Delivered the Kanban board ahead of schedule with thoughtful keyboard accessibility and clean optimistic UI updates.",
        createdAt: daysAgo(14),
      },
      {
        userId: alex.id,
        ratedById: admin.id,
        score: 5,
        qualityScore: 5,
        timelinessScore: 4,
        communicationScore: 5,
        period: "Sprint 12",
        feedback:
          "Strong execution on native dialog architecture and analytics visualizations. Great collaboration in PR reviews.",
        createdAt: daysAgo(2),
      },
      {
        userId: maya.id,
        ratedById: admin.id,
        score: 4,
        qualityScore: 5,
        timelinessScore: 4,
        communicationScore: 4,
        period: "Sprint 11",
        feedback:
          "Rock-solid RBAC enforcement and Neon connection pooling. Watch out for estimation buffer on infrastructure tasks.",
        createdAt: daysAgo(14),
      },
      {
        userId: maya.id,
        ratedById: admin.id,
        score: 5,
        qualityScore: 5,
        timelinessScore: 4,
        communicationScore: 5,
        period: "Sprint 12",
        feedback:
          "Excellent backend architecture for ratings and analytics aggregation with clear status updates.",
        createdAt: daysAgo(2),
      },
      {
        userId: jordan.id,
        ratedById: admin.id,
        score: 5,
        qualityScore: 5,
        timelinessScore: 5,
        communicationScore: 5,
        period: "Sprint 11",
        feedback:
          "Super crisp visual hierarchy and accessible priority iconography—zero contrast issues across light and dark modes.",
        createdAt: daysAgo(14),
      },
      {
        userId: jordan.id,
        ratedById: admin.id,
        score: 4,
        qualityScore: 5,
        timelinessScore: 4,
        communicationScore: 4,
        period: "Sprint 12",
        feedback:
          "Admin scorecard design feels intuitive and clean. Looking forward to wrapping up the KPI empty states.",
        createdAt: daysAgo(3),
      },
    ],
  });

  // Initial Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        action: "CREATED",
        details: "Lemi Gobena created project CORE, WEB, and DES and assigned initial sprint tasks.",
        actorId: admin.id,
        createdAt: daysAgo(25),
      },
      {
        action: "STATUS_CHANGED",
        details: "Alex Rivera moved WEB-101 to Done.",
        taskId: createdTasks.find((t) => t.issueKey === "WEB-101")?.id,
        actorId: alex.id,
        createdAt: daysAgo(14),
      },
      {
        action: "STATUS_CHANGED",
        details: "Maya Chen moved CORE-101 to Done.",
        taskId: createdTasks.find((t) => t.issueKey === "CORE-101")?.id,
        actorId: maya.id,
        createdAt: daysAgo(16),
      },
      {
        action: "RATED",
        details: "Lemi Gobena submitted Sprint 12 performance ratings for the engineering & design team.",
        actorId: admin.id,
        createdAt: daysAgo(2),
      },
    ],
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
