import { PrismaClient, Priority, Role, TaskStatus, type Prisma } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

/**
 * Returns a Date anchored relative to Dec 16, 2026 (current workspace reference date)
 * or today's calendar date at the given hour/minute.
 */
function atDayOffset(dayOffset: number, hour: number, minute = 0): Date {
  const base = new Date();
  base.setHours(hour, minute, 0, 0);
  base.setDate(base.getDate() + dayOffset);
  return base;
}

interface MemberPlan {
  key: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  jobTitle: string;
  avatarColor: string;
  portalName: string;
  repoName: string;
  peerRepoName: string;
  peerOwnerName: string;
  figmaTasks: string[]; // 28 tasks (4/day x 7 days)
  frontendTasks: string[]; // 24 build tasks + 4 peer cross-check tasks = 28 tasks
  apiTasks: string[]; // 28 tasks (4/day x 7 days)
}

const TEAM_PLANS: MemberPlan[] = [
  {
    key: "lemi",
    name: "Lemi Gobena",
    email: "lemi@safar.app",
    password: "lemi123",
    role: Role.ADMIN,
    jobTitle: "Project Manager · Developer Web",
    avatarColor: "#0c66e4",
    portalName: "Developer Web",
    repoName: "Safar_Developer_Web",
    peerRepoName: "Safar_StationOperator_Web",
    peerOwnerName: "Olit Oljira",
    figmaTasks: [
      "Figma: Safar Design Tokens (#0F5C53, Inter/Noto Ethiopic, 5 Badges), Login & Diagnostics Overview",
      "Figma: Developer Web Gateway Health Cards (Telebirr & *842#) & Federal/Regional Provisioning",
      "Figma: Developer Web Read-Only Audit Stream, Detail Drawer & System Config (10m Lock TTL)",
    ],
    frontendTasks: [
      "Scaffold Safar_Developer_Web layout, Safar Teal tokens, EN|AM|AO switcher & LoginPage.tsx",
      "Build DashboardPage.tsx Diagnostics Overview KPIs, Top Accounts & API latency table",
      "Build GatewayStatusPage.tsx Telebirr, CBE Birr & *842# USSD/SMS adapter health monitor",
      "Build UsersRbacPage.tsx Federal & Regional provisioning modal and 7-role status toggles",
      "Build AuditLogsPage.tsx immutable audit stream with actor/action/date filters & drawer",
      "Build SystemConfigPage.tsx (10m seat-lock TTL, flags) & run production Vite build QA",
      "Cross-check Olit's Safar_StationOperator_Web: audit #0F5C53 palette, EN|AM|AO & Dashboard",
      "Cross-check Olit's Safar_StationOperator_Web: verify 2+2 Seat Grid, Cash Checkout, APR & NID flow",
    ],
    apiTasks: [
      "Implement auth.middleware.ts (JWT verify) & rbac.middleware.ts (7-role RBAC guards)",
      "Implement validate.middleware.ts (Zod schemas), error.middleware.ts & API rate limiting",
      "Implement developers module: GET /api/developers diagnostics & PATCH /api/developers/config",
      "Implement POST /api/developers/accounts Federal & Regional provisioning with audit hooks",
      "Implement mobileMoney.adapter.ts Telebirr/CBE Birr signature verify & gateway health API",
      "Implement ussdSms.adapter.ts *842# session state machine & EN/AM/AO SMS adapter",
      "Implement audit module: GET /api/audit append-only audit query with cursor pagination",
      "Wire Safar_Developer_Web LoginPage, DashboardPage & GatewayStatusPage to Safar_Backend",
      "Wire UsersRbacPage, AuditLogsPage & SystemConfigPage to live backend APIs",
      "Run end-to-end 7-role RBAC, gateway timeout & contract.json verification for Developer APIs",
    ],
  },
  {
    key: "olit",
    name: "Olit Oljira",
    email: "olit@safar.app",
    password: "olit123",
    role: Role.MEMBER,
    jobTitle: "Web Lead · Station Operator Web",
    avatarColor: "#0f766e",
    portalName: "Station Operator Web",
    repoName: "Safar_StationOperator_Web",
    peerRepoName: "Safar_StationManager_Web",
    peerOwnerName: "Bekalu Addisu",
    figmaTasks: [
      "Figma: Station Operator Login & Terminal Dashboard (Departures, Pending, Revenue, EN|AM|AO)",
      "Figma: Trips & Capability Check Table + APR-2026-XXXX Clearance Slip Modal",
      "Figma: Walk-in 2+2 Seat Grid (Free/Locked 09:42/Occupied/Selected) & Cash Checkout Drawer",
      "Figma: Driver NID Registry (Operator-only onboarding) & Daily Money Settlement Frames",
    ],
    frontendTasks: [
      "Build Safar_StationOperator_Web LoginPage, 240px sidebar, EN|AM|AO & DashboardPage KPIs",
      "Build TripsPage.tsx departure table (Route, Plate, NID, Seats, Status pills & search)",
      "Build APR-2026-XXXX Capability Check modal & Pass/Fail vehicle/driver inspection form",
      "Build TicketingPage.tsx interactive 2+2 bus seat grid with 10-minute lock countdown timer",
      "Build Walk-in Cash Checkout drawer, ETB tabular-nums receipt & printable ticket summary",
      "Build DriverCheckInPage.tsx (Operator-only Driver NID Registry & Daily Cash Settlement QA)",
      "Cross-check Bekalu's Safar_StationManager_Web: audit Red Flag Banner, Operators & Driver/Vehicle tables",
      "Cross-check Bekalu's Safar_StationManager_Web: test Flagged Correction Drawer, Reports & Vite build",
    ],
    apiTasks: [
      "Implement station-operators module: GET /api/station-operators/dashboard KPIs",
      "Implement GET /api/trips terminal departure listing with corridor, plate & status filters",
      "Implement approvals module: POST /api/approvals capability check & APR-2026-XXXX slip API",
      "Implement reservations module: POST /api/reservations 2+2 seat hold (10m TTL & 409 conflict)",
      "Implement seatLock.job.ts expiry worker & POST /api/reservations/checkout cash ticketing",
      "Implement GET /api/drivers/nid/:nid lookup & POST /api/drivers Operator-only NID registration",
      "Implement POST /api/station-operators/settlements daily cash reconciliation & audit logs",
      "Wire Safar_StationOperator_Web LoginPage, DashboardPage & TripsPage + APR modal to APIs",
      "Wire TicketingPage (2+2 seat grid + cash checkout) & DriverCheckInPage (NID + settlements)",
      "Integration tests for concurrent seat locks, seatLock.job.ts expiry & STATION_OPERATOR RBAC",
    ],
  },
  {
    key: "bekalu",
    name: "Bekalu Addisu",
    email: "bekalu@safar.app",
    password: "bekalu123",
    role: Role.MEMBER,
    jobTitle: "Quality & Docs · Station Manager Web",
    avatarColor: "#4f46e5",
    portalName: "Station Manager Web",
    repoName: "Safar_StationManager_Web",
    peerRepoName: "Safar_RegionalManager_Web",
    peerOwnerName: "Hire Bikila",
    figmaTasks: [
      "Figma: Station Manager Login & Oversight Dashboard (Red Flag Alert Banner + KPIs)",
      "Figma: Operator Management Table & Add/Suspend Station Operator Modal",
      "Figma: Driver & Vehicle Registry Table + Capability Inspection & Suspension Modal",
      "Figma: Flagged Departure Correction Drawer & Station Reports (CSV/PDF) Frames",
    ],
    frontendTasks: [
      "Build Safar_StationManager_Web LoginPage, EN|AM|AO switcher & DashboardPage Red Flag Banner",
      "Build OperatorsPage.tsx Station Operator directory table & Add/Suspend Operator modal",
      "Build DriversVehiclesPage.tsx searchable Driver/Vehicle registry & capability status badges",
      "Build ApprovalsPage.tsx pending & flagged departures queue with status filters",
      "Build Flagged Departure Correction Drawer (audit reason validation + Resolve/Escalate)",
      "Build ReportsPage.tsx (daily station revenue, CSV/PDF export & Vite production build QA)",
      "Cross-check Hire's Safar_RegionalManager_Web: audit #0F5C53 palette, Dashboard KPIs & Stations",
      "Cross-check Hire's Safar_RegionalManager_Web: test RoutesPage corridors, Regional Flags & Vite build",
    ],
    apiTasks: [
      "Implement station-managers module: GET /api/station-managers/overview KPIs & flags",
      "Implement GET / POST / PATCH /api/station-managers/operators CRUD & status toggle",
      "Implement vehicles module: GET /api/vehicles & PATCH /api/vehicles/:id/capability API",
      "Implement GET /api/approvals/flagged & POST /api/approvals/:id/correct resolution API",
      "Implement GET /api/reports/station daily station revenue, departures & CSV export API",
      "Enforce station-scoped RBAC guard & immutable audit logging on operator/flag mutations",
      "Wire Safar_StationManager_Web LoginPage, DashboardPage & OperatorsPage to Safar_Backend",
      "Wire DriversVehiclesPage, ApprovalsPage Correction Drawer & ReportsPage to live APIs",
      "Integration tests for station-scoped RBAC isolation & duplicate flag correction guards",
      "Optimize station queries & verify end-to-end Station Manager workflow smoke suite",
    ],
  },
  {
    key: "hire",
    name: "Hire Bikila",
    email: "hire@safar.app",
    password: "hire123",
    role: Role.MEMBER,
    jobTitle: "Back End Lead · Regional Manager Web",
    avatarColor: "#b45309",
    portalName: "Regional Manager Web",
    repoName: "Safar_RegionalManager_Web",
    peerRepoName: "Safar_FederalManager_Web",
    peerOwnerName: "Abel Tezare",
    figmaTasks: [
      "Figma: Regional Manager Login & Regional Overview Dashboard (KPIs + Corridor Chart)",
      "Figma: Stations Directory, Create Station Modal & Station Manager Provisioning",
      "Figma: Corridors & Routes Table + Add/Edit Intercity Corridor Modal",
      "Figma: Regional Compliance Flags Drawer & Regional Analytics / Report Export Frames",
    ],
    frontendTasks: [
      "Build Safar_RegionalManager_Web LoginPage, EN|AM|AO switcher & DashboardPage KPIs/chart",
      "Build StationsPage.tsx directory, Create Station modal & Station Manager provisioning",
      "Build RoutesPage.tsx intercity corridors table (ETB tariffs) & Add/Edit Corridor modal",
      "Build ApprovalsPage.tsx Regional Compliance Flags table & escalation side drawer",
      "Build ReportsPage.tsx Regional analytics export & run Vite/TypeScript production build QA",
      "Cross-check Abel's Safar_FederalManager_Web: audit MoL Overview, Fare Editor & 7 Reports Grid",
      "Cross-check Abel's Safar_FederalManager_Web: test Flagged Trips, AuditLogsPage & clean build",
    ],
    apiTasks: [
      "Finalize Prisma schema, contract.json, db.ts connection pooling & composite indexes",
      "Implement regional-managers module: GET /api/regional-managers/overview KPIs",
      "Implement stations module: GET / POST / PATCH /api/stations & station-managers provisioning",
      "Implement routes module: GET / POST / PATCH /api/routes intercity corridor endpoints",
      "Implement tripFlag.job.ts scheduled compliance worker for unapproved/delayed departures",
      "Implement GET /api/approvals/regional & POST /api/approvals/regional/:id/escalate",
      "Implement GET /api/reports/regional regional utilization & revenue export API",
      "Enforce region-scoped RBAC isolation across stations, routes & regional reports",
      "Wire Safar_RegionalManager_Web (Dashboard, Stations, Routes, Approvals, Reports) to APIs",
      "Integration tests for tripFlag.job.ts, region RBAC isolation & <50ms query benchmarks",
      "Review teammate backend PRs against contract.json & run full Safar_Backend smoke suite",
    ],
  },
  {
    key: "abel",
    name: "Abel Tezare",
    email: "abel@safar.app",
    password: "abel123",
    role: Role.MEMBER,
    jobTitle: "Test, Data & Sec · Federal Manager Web",
    avatarColor: "#047857",
    portalName: "Federal Manager Web",
    repoName: "Safar_FederalManager_Web",
    peerRepoName: "Safar_Passenger_Mobile",
    peerOwnerName: "Misganaw Habtamu",
    figmaTasks: [
      "Figma: Federal Manager Login (MoL Crest) & National Overview Dashboard Frames",
      "Figma: Regional Manager Provisioning & Official Fare (ETB) Editor + Confirmation Modal",
      "Figma: 7 Ministry Reports Grid (Operations, Revenue, Safety, Audit) & CSV/PDF Preview",
      "Figma: National Flagged Trips & Immutable Audit Log (Multi-Facet Filter) Frames",
    ],
    frontendTasks: [
      "Build Safar_FederalManager_Web LoginPage, EN|AM|AO, DashboardPage & NationalOverviewPage",
      "Build Regional Manager provisioning & Official Fare (ETB) Editor with confirmation modal",
      "Build MinistryReportsPage.tsx (all 7 Ministry Report cards + CSV & printable PDF export)",
      "Build FlaggedTripsPage.tsx national compliance table, filters & trip inspection modal",
      "Build AuditLogsPage.tsx read-only immutable audit log table, XSS escaping & Vite build QA",
      "Cross-check Misganaw's Safar_Passenger_Mobile: verify no 'Pay at Station' & check 2+2 seat map",
      "Cross-check Misganaw's Safar_Passenger_Mobile: test *842# banner, EN|AM|AO, QR & flutter analyze",
    ],
    apiTasks: [
      "Implement federal-managers module: GET /api/federal-managers/overview national KPIs",
      "Implement POST /api/federal-managers/regional-managers & GET/PATCH /fares Official ETB API",
      "Implement all 7 Ministry Report generators in reports.service.ts (/api/reports/ministry/:id)",
      "Implement GET /api/federal-managers/flagged-trips & GET /api/audit/federal query APIs",
      "Enforce append-only Audit_Logs protection (no UPDATE/DELETE) & CSV formula escaping",
      "Harden auth.schema.ts, password hashing, JWT rotation, CORS & Helmet security headers",
      "Wire Safar_FederalManager_Web (NationalOverview, Fare Editor, 7 Reports) to Safar_Backend",
      "Wire FlaggedTripsPage & AuditLogsPage to live national compliance & audit APIs",
      "Security test suite: verify all 7-role RBAC boundaries return 403 on unauthorized routes",
      "Regression test all Zod schemas against SQL injection & invalid ETB fare bounds",
    ],
  },
  {
    key: "misganaw",
    name: "Misganaw Habtamu",
    email: "misganaw@safar.app",
    password: "misganaw123",
    role: Role.MEMBER,
    jobTitle: "Mobile Lead · Passenger Mobile",
    avatarColor: "#d97706",
    portalName: "Passenger Mobile",
    repoName: "Safar_Passenger_Mobile",
    peerRepoName: "Safar_Driver_Mobile",
    peerOwnerName: "Fita Alemayehu",
    figmaTasks: [
      "Figma: Passenger Splash, EN|AM|AO Switcher, Login/Register & Search Trips + *842# Banner",
      "Figma: Trip Results & Interactive 2+2 Seat Map (Free/Locked 09:42/Occupied/Selected)",
      "Figma: Mobile Money Checkout (Telebirr & CBE Birr — no Pay at Station) & Processing",
      "Figma: My Tickets QR Boarding Pass, Ticket Detail & Profile / Trip History Frames",
    ],
    frontendTasks: [
      "Scaffold Safar_Passenger_Mobile theme (#0F5C53/#D97706), EN|AM|AO l10n & auth Login/Register",
      "Implement trips feature: Search Trips, corridor/date pickers, *842# Banner & Trip Results",
      "Implement reservations feature: Interactive 2+2 Seat Map widget & 10-minute lock timer",
      "Implement payments feature: Telebirr/CBE Birr Checkout (Pay-at-Station disabled) & My Tickets QR",
      "Implement profile feature: Trip History, empty/retry sheets, widget tests & flutter analyze",
      "Cross-check Fita's Safar_Driver_Mobile: verify Demand Split cards & no driver self-signup",
      "Cross-check Fita's Safar_Driver_Mobile: test Announce Trip sheet, Manifest, Settlements & analyze",
    ],
    apiTasks: [
      "Implement passengers module: POST /api/passengers/register & GET /api/passengers/trips",
      "Implement GET /api/trips/:id/seats & POST/DELETE /api/reservations/hold|release 10m TTL",
      "Implement payments module: POST /api/payments/initiate & webhook Telebirr/CBE Birr API",
      "Block PAY_AT_STATION on Passenger checkout & implement signed GET /api/passengers/tickets QR",
      "Implement *842# USSD trip search, booking & EN/AM/AO SMS receipts in ussdSms.adapter.ts",
      "Wire Safar_Passenger_Mobile auth, trips (Search + *842#) & reservations (2+2 Seat Map)",
      "Wire payments (Telebirr/CBE Birr Checkout), My Tickets QR & profile in Flutter",
      "Handle 409 Conflict (seat grabbed) & 410 Gone (lock expired) + offline retries in Flutter",
      "Integration tests for Mobile Money webhook idempotency, lock TTL & PASSENGER RBAC",
      "Run end-to-end Passenger booking & *842# USSD fallback smoke test",
    ],
  },
  {
    key: "fita",
    name: "Fita Alemayehu",
    email: "fita@safar.app",
    password: "fita123",
    role: Role.MEMBER,
    jobTitle: "Req & Analysis · Driver Mobile",
    avatarColor: "#0f5c53",
    portalName: "Driver Mobile",
    repoName: "Safar_Driver_Mobile",
    peerRepoName: "Safar_Developer_Web",
    peerOwnerName: "Lemi Gobena",
    figmaTasks: [
      "Figma: Driver Login (Operator NID-only, no self-signup) & Outbound/Return Demand Split",
      "Figma: Announce Intended Trip Bottom Sheet & Vehicle Capability Status Card",
      "Figma: My Trips (APR & Boarding Badges) & Passenger Manifest Check-in List",
      "Figma: Delay/Cancel Trip Alert Sheet, Cash Settlement Summary & Profile (EN|AM|AO)",
    ],
    frontendTasks: [
      "Scaffold Safar_Driver_Mobile theme/l10n & auth NID-provisioned Login (no self-signup)",
      "Implement dashboard feature: Outbound vs Return Demand Split cards & corridor queue",
      "Implement trips feature: Announce Intended Trip sheet, My Trips & Passenger Manifest",
      "Implement Delay/Cancel Trip alert sheet & vehicle capability / APR warning banner",
      "Implement earnings Cash Settlement Summary, profile (EN|AM|AO) & flutter analyze QA",
      "Cross-check Lemi's Safar_Developer_Web: audit #0F5C53 palette, EN|AM|AO & GatewayStatusPage",
      "Cross-check Lemi's Safar_Developer_Web: verify UsersRbacPage, AuditLogsPage & SystemConfigPage",
    ],
    apiTasks: [
      "Implement POST /api/auth/driver-login NID auth & block driver self-registration",
      "Implement GET /api/drivers/demand outbound vs return corridor demand split API",
      "Implement POST/GET /api/drivers/trips Announce Intended Trip (with vehicle check) & trip list",
      "Implement GET /api/drivers/trips/:id/manifest passenger boarding manifest & seats API",
      "Implement PATCH /api/drivers/trips/:id/delay|cancel + *842#/SMS passenger alerts",
      "Implement GET /api/drivers/vehicle capability & GET /api/drivers/settlements payout API",
      "Wire Safar_Driver_Mobile auth, dashboard (Demand Split) & vehicle screens to APIs",
      "Wire trips (Announce, Manifest, Delay/Cancel), earnings (Settlements) & profile in Flutter",
      "Unit & integration tests for demand split math, APR transition & DRIVER RBAC guard",
      "Run end-to-end Driver trip announcement -> manifest -> cash settlement smoke suite",
    ],
  },
];

async function main() {
  console.log("Seeding SAFAR Group 15 workspace on Neon PostgreSQL...");

  // Verify no peer cross-check task reviews own repo
  for (const plan of TEAM_PLANS) {
    if (plan.peerRepoName === plan.repoName) {
      throw new Error(`Invalid cross-check config for ${plan.name}: cannot review own repo`);
    }
  }

  // Clean existing records
  await prisma.taskAttachment.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.subtask.deleteMany();
  await prisma.userRating.deleteMany();
  await prisma.task.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  // 1. Register Admin (Lemi Gobena) + all 6 teammates with simple passwords
  const userMap = new Map<string, { id: string; name: string; role: Role }>();
  for (const plan of TEAM_PLANS) {
    const created = await prisma.user.create({
      data: {
        name: plan.name,
        email: plan.email,
        passwordHash: hashPassword(plan.password),
        role: plan.role,
        jobTitle: plan.jobTitle,
        avatarColor: plan.avatarColor,
      },
    });
    userMap.set(plan.key, {
      id: created.id,
      name: created.name,
      role: created.role,
    });
  }

  const admin = userMap.get("lemi")!;

  // 2. Create 3 Projects representing the 3 sprints
  const figProject = await prisma.project.create({
    data: {
      key: "FIG",
      name: "SAFAR Figma UI/UX",
      description:
        "Week -2 (Dec 2–8): Design System & 7 role-specific Figma frame deliverables (In Review).",
      color: "#0f766e",
      createdById: admin.id,
    },
  });

  const feProject = await prisma.project.create({
    data: {
      key: "FE",
      name: "SAFAR Frontend & Cross-Check",
      description:
        "Last 7 Days (Dec 9–15): All 7 Web/Mobile frontends plus peer cross-check reviews (To Do).",
      color: "#0c66e4",
      createdById: admin.id,
    },
  });

  const apiProject = await prisma.project.create({
    data: {
      key: "API",
      name: "SAFAR Backend API & Integration",
      description:
        "Next 7 Days (Dec 16–22): Safar_Backend modules, adapters, RBAC, and API wiring (Backlog).",
      color: "#d97706",
      createdById: admin.id,
    },
  });

  // Exact target totals:
  // - FIG (IN_REVIEW, Dec 2–8): 27 tasks total (Lemi 3, 6 teammates x 4 = 27)
  // - FE  (TODO,      Dec 9–15): 52 tasks total (first 3 get 8, next 4 get 7 = 52; includes peer cross-checks)
  // - API (BACKLOG,   Dec 16–22): 71 tasks total (Hire Back End Lead 11, other 6 x 10 = 71)
  // Every scheduled day for any user has between 2 and 5 tasks (min 2, max 5).
  const FIG_COUNTS = [3, 4, 4, 4, 4, 4, 4]; // sum = 27
  const FE_COUNTS = [8, 8, 8, 7, 7, 7, 7]; // sum = 52
  const API_COUNTS = [10, 10, 10, 11, 10, 10, 10]; // sum = 71 (Hire = idx 3 gets 11)

  function splitIntoDays(total: number): number[] {
    if (total === 3) return [3];
    if (total === 4) return [2, 2];
    if (total === 7) return [4, 3];
    if (total === 8) return [4, 4];
    if (total === 10) return [4, 3, 3];
    if (total === 11) return [4, 4, 3];
    return [total];
  }

  const taskRows: Prisma.TaskCreateManyInput[] = [];
  let figCounter = 100;
  let feCounter = 100;
  let apiCounter = 100;
  let position = 0;

  const prioritiesCycle: Priority[] = [
    Priority.HIGH,
    Priority.MEDIUM,
    Priority.URGENT,
    Priority.LOW,
  ];

  for (let uIdx = 0; uIdx < TEAM_PLANS.length; uIdx++) {
    const plan = TEAM_PLANS[uIdx];
    const assignee = userMap.get(plan.key)!;

    // Phase 1: Figma (Dec 2–8, IN_REVIEW)
    const figTotal = FIG_COUNTS[uIdx];
    const figDays = splitIntoDays(figTotal);
    let figCursor = 0;
    for (let d = 0; d < figDays.length; d++) {
      const offset = -14 + ((d * 3 + uIdx) % 7);
      const dayCount = figDays[d];
      for (let slot = 0; slot < dayCount; slot++) {
        const title = plan.figmaTasks[figCursor++];
        figCounter += 1;
        taskRows.push({
          issueKey: `FIG-${figCounter}`,
          title,
          description: `Figma design deliverable for ${plan.portalName} (${plan.repoName}). Created per Safar UI & Design System specifications.`,
          status: TaskStatus.IN_REVIEW,
          priority: prioritiesCycle[(figCursor + d) % prioritiesCycle.length],
          storyPoints: slot === 0 ? 3 : 2,
          labels: ["figma", "ui-ux", plan.key],
          position: position++,
          createdAt: atDayOffset(offset, 9, slot * 10),
          dueDate: atDayOffset(offset, 23, 59),
          completedAt: null,
          projectId: figProject.id,
          assigneeId: assignee.id,
          createdById: admin.id,
        });
      }
    }

    // Phase 2: Frontend + Peer Cross-Check (Dec 9–15, TODO)
    const feTotal = FE_COUNTS[uIdx];
    const selectedFrontendTasks = plan.frontendTasks;
    if (selectedFrontendTasks.length !== feTotal) {
      throw new Error(`Expected ${feTotal} FE tasks for ${plan.name}, got ${selectedFrontendTasks.length}`);
    }
    const feDays = splitIntoDays(feTotal);
    let feCursor = 0;
    for (let d = 0; d < feDays.length; d++) {
      const offset = -7 + ((d * 3 + uIdx) % 7);
      const dayCount = feDays[d];
      for (let slot = 0; slot < dayCount; slot++) {
        const title = selectedFrontendTasks[feCursor++];
        const isCrossCheck = title.startsWith("Cross-check ");
        if (isCrossCheck && title.includes(plan.repoName)) {
          throw new Error(
            `Cross-check violation: ${plan.name} assigned review of own repo ${plan.repoName}`
          );
        }
        feCounter += 1;
        taskRows.push({
          issueKey: `FE-${feCounter}`,
          title,
          description: isCrossCheck
            ? `Peer code & UI cross-check review of ${plan.peerOwnerName}'s ${plan.peerRepoName}. Verified Safar palette (#0F5C53), language switcher (EN|AM|AO), component structure, and build cleanliness.`
            : `Frontend implementation task in ${plan.repoName} (${plan.portalName}).`,
          status: TaskStatus.TODO,
          priority: isCrossCheck
            ? Priority.HIGH
            : prioritiesCycle[(feCursor + 1) % prioritiesCycle.length],
          storyPoints: isCrossCheck ? 3 : slot === 0 ? 5 : 3,
          labels: isCrossCheck
            ? ["cross-check", "peer-review", plan.key]
            : ["frontend", plan.key],
          position: position++,
          createdAt: atDayOffset(offset, 9, slot * 15),
          dueDate: atDayOffset(offset, 23, 59),
          completedAt: null,
          projectId: feProject.id,
          assigneeId: assignee.id,
          createdById: admin.id,
        });
      }
    }

    // Phase 3: Backend API & Integration (Dec 16–22, BACKLOG)
    const apiTotal = API_COUNTS[uIdx];
    const apiDays = splitIntoDays(apiTotal);
    let apiCursor = 0;
    for (let d = 0; d < apiDays.length; d++) {
      const offset = (d * 2 + (uIdx % 2)) % 7;
      const dayCount = apiDays[d];
      for (let slot = 0; slot < dayCount; slot++) {
        const title = plan.apiTasks[apiCursor++];
        apiCounter += 1;
        taskRows.push({
          issueKey: `API-${apiCounter}`,
          title,
          description: `Backend API & integration task connecting Safar_Backend to ${plan.repoName} (${plan.portalName}). Scheduled in Backlog for the next 7-day API sprint.`,
          status: TaskStatus.BACKLOG,
          priority:
            slot === 0
              ? Priority.URGENT
              : slot === 1
              ? Priority.HIGH
              : Priority.MEDIUM,
          storyPoints: slot === 0 ? 5 : 3,
          labels: ["backend", "api", plan.key],
          position: position++,
          createdAt: atDayOffset(0, 8, 0),
          dueDate: atDayOffset(offset, 23, 59),
          completedAt: null,
          projectId: apiProject.id,
          assigneeId: assignee.id,
          createdById: admin.id,
        });
      }
    }
  }

  await prisma.task.createMany({ data: taskRows });

  // 4. Add Sprint Ratings from Admin (Lemi Gobena) for all 6 teammates
  const ratingData = [
    {
      key: "olit",
      score: 5,
      qualityScore: 5,
      timelinessScore: 5,
      communicationScore: 5,
      period: "Frontend Sprint (Dec 9–15)",
      feedback:
        "Delivered Station Operator Web (2+2 seat grid, APR modal, NID registry) completely on time plus thorough cross-check of Station Manager Web.",
    },
    {
      key: "bekalu",
      score: 5,
      qualityScore: 5,
      timelinessScore: 5,
      communicationScore: 5,
      period: "Frontend Sprint (Dec 9–15)",
      feedback:
        "Completed Station Manager Web Red Flag Banner & Correction Drawer ahead of schedule, with high-quality peer review of Regional Manager Web.",
    },
    {
      key: "hire",
      score: 5,
      qualityScore: 5,
      timelinessScore: 5,
      communicationScore: 4,
      period: "Frontend Sprint (Dec 9–15)",
      feedback:
        "Strong delivery of Regional Manager Web corridors and stations views. Ready to lead the upcoming 7-day Safar_Backend API sprint.",
    },
    {
      key: "abel",
      score: 5,
      qualityScore: 5,
      timelinessScore: 5,
      communicationScore: 5,
      period: "Frontend Sprint (Dec 9–15)",
      feedback:
        "Completed all 7 Ministry Reports, Official ETB Fare Editor, and Audit Log UI cleanly, plus detailed security-minded review of Passenger Mobile.",
    },
    {
      key: "misganaw",
      score: 5,
      qualityScore: 5,
      timelinessScore: 5,
      communicationScore: 5,
      period: "Frontend Sprint (Dec 9–15)",
      feedback:
        "Built the Flutter Passenger Mobile seat map, Telebirr checkout, *842# banner, and QR tickets cleanly with zero leftover frontend tasks.",
    },
    {
      key: "fita",
      score: 5,
      qualityScore: 5,
      timelinessScore: 5,
      communicationScore: 5,
      period: "Frontend Sprint (Dec 9–15)",
      feedback:
        "Delivered Driver Mobile Demand Split, Announce Trip sheet, and Settlements with full SRS alignment and helpful Developer Web cross-check.",
    },
  ];

  await prisma.userRating.createMany({
    data: ratingData.map((r) => ({
      userId: userMap.get(r.key)!.id,
      ratedById: admin.id,
      score: r.score,
      qualityScore: r.qualityScore,
      timelinessScore: r.timelinessScore,
      communicationScore: r.communicationScore,
      period: r.period,
      feedback: r.feedback,
      createdAt: atDayOffset(0, 8, 15),
    })),
  });

  await prisma.activityLog.create({
    data: {
      action: "SPRINT_PLAN_SYNCED",
      details:
        "Lemi Gobena registered all 6 teammates, closed 100% of Figma & Frontend+Cross-Check sprints, and assigned 7-day API sprint tasks.",
      actorId: admin.id,
      createdAt: atDayOffset(0, 8, 20),
    },
  });

  console.log(
    `Seed completed! Created 7 users, 3 projects, ${taskRows.length} tasks (27 FIG IN_REVIEW, 52 FE+CrossCheck TODO, 71 API BACKLOG; 2–5 tasks/scheduled day).`
  );
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
