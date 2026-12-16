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
      "Create Safar Figma color styles (#0F5C53, #147D70, #CCFBF1, #D97706)",
      "Configure Inter & Noto Sans Ethiopic typography scale in Figma",
      "Build reusable 5-state semantic badge components (Approved/Boarding/Locked/Flagged/Departed)",
      "Set up 1440x900 Developer Web master grid & 240px sidebar frame",
      "Design Developer Web / Login screen with role badge & EN/AM/AO toggle",
      "Design Developer Web / Diagnostics Overview KPI cards & latency tiles",
      "Design Developer Web / Gateway Adapter Health cards (Telebirr & *842#)",
      "Create empty & degraded adapter alert states for Diagnostics screen",
      "Design Developer Web / Federal & Regional Account Provisioning table",
      "Design Provision Account modal dialog with role assignment dropdown",
      "Design Developer Web / Read-Only Audit Stream filter bar & timeline",
      "Design Audit Log detail drawer with immutable hash metadata",
      "Design Developer Web / System Config feature flags & TTL controls",
      "Design 10-minute seat lock TTL & gateway timeout form states",
      "Add Top Accounts & API rate-limit diagnostics table frames",
      "Design mobile responsive breakpoint checks for Developer sidebar",
      "Verify 4.5:1 text contrast across all Developer Web Figma frames",
      "Standardize 1px #E2E8F0 borders and 8px card radii across frames",
      "Link interactive Figma prototype flows between Developer sidebar routes",
      "Add Ethiopian corridor & ETB currency sample data across frames",
      "Audit Developer Web error & permission-denied states in Figma",
      "Review Figma color & badge consistency across all 6 teammate sections",
      "Annotate spacing tokens (4/8/12/16/24px) for Developer handoff",
      "Resolve component variant naming drift in shared Figma library",
      "Finalize Developer Web / Top Accounts & Gateway alert overlays",
      "Conduct Group 15 pre-build Figma design review across 7 frontends",
      "Export Safar UI & Design System reference assets for engineering",
      "Sign off on Figma Phase 1 frames and unlock frontend sprint",
    ],
    frontendTasks: [
      "Scaffold Safar_Developer_Web Vite + TypeScript + Tailwind shell",
      "Implement Safar Teal theme tokens and EN|AM|AO switcher in header",
      "Build Developer Web LoginPage.tsx with validation & session handling",
      "Build 240px sidebar navigation and protected route layout",
      "Build DashboardPage.tsx diagnostics overview with latency KPIs",
      "Build GatewayStatusPage.tsx Telebirr & CBE Birr health cards",
      "Add *842# USSD/SMS gateway status monitor and retry indicator",
      "Build UsersRbacPage.tsx Federal & Regional account provisioning table",
      "Implement Create Federal/Regional Manager modal in UsersRbacPage.tsx",
      "Build role matrix editor & account status toggle controls",
      "Build AuditLogsPage.tsx read-only immutable audit stream view",
      "Add actor, action, and date-range filters to AuditLogsPage.tsx",
      "Build SystemConfigPage.tsx for seat-lock TTL & adapter thresholds",
      "Add client-side API mock adapters for Developer Web demo routes",
      "Implement accessible table sorting and keyboard focus outlines",
      "Verify responsive layout on 1280px and 375px viewports",
      "Run ESLint and TypeScript strict check on Safar_Developer_Web",
      "Verify Login -> Diagnostics -> Audit Logs navigation flow",
      "Add loading skeletons and error boundary states across pages",
      "Standardize ETB JetBrains Mono tabular-nums formatting",
      "Optimize bundle chunks and verify production Vite build",
      "Update Safar_Developer_Web README and environment template",
      "Tag Safar_Developer_Web frontend v1.0 milestone",
      "Complete final frontend visual QA on Developer Web portal",
      // 4 Peer Cross-Check tasks (reviewing Olit Oljira's Safar_StationOperator_Web)
      "Cross-check Olit's Safar_StationOperator_Web: audit #0F5C53 palette & EN|AM|AO switcher",
      "Cross-check Olit's Safar_StationOperator_Web: verify Walk-in 2+2 seat grid & cash checkout UX",
      "Cross-check Olit's Safar_StationOperator_Web: test APR capability check modal & NID flow",
      "Cross-check Olit's Safar_StationOperator_Web: verify TypeScript build & edge-case states",
    ],
    apiTasks: [
      "Design /api/developers diagnostics health-check endpoint in Safar_Backend",
      "Implement GET /api/developers/gateways aggregating Telebirr & *842# adapters",
      "Implement mobileMoney.adapter.ts signature verification & callback parser",
      "Implement ussdSms.adapter.ts *842# session state machine endpoints",
      "Build POST /api/developers/accounts for Federal/Regional account provisioning",
      "Implement rbac.middleware.ts strict 7-role route authorization guards",
      "Implement auth.middleware.ts JWT access & refresh token verification",
      "Build GET /api/audit append-only audit log query with cursor pagination",
      "Add audit write hooks on account provisioning and role mutations",
      "Build GET & PATCH /api/developers/config for seat-lock TTL settings",
      "Implement centralized error.middleware.ts structured API error codes",
      "Add Zod validation schemas in validate.middleware.ts for developer routes",
      "Wire Safar_Developer_Web LoginPage to POST /api/auth/login",
      "Wire DashboardPage.tsx diagnostics cards to live /api/developers endpoint",
      "Wire GatewayStatusPage.tsx to /api/developers/gateways",
      "Wire UsersRbacPage.tsx table & modal to /api/developers/accounts",
      "Wire AuditLogsPage.tsx filters to GET /api/audit",
      "Wire SystemConfigPage.tsx form to PATCH /api/developers/config",
      "Add rate-limiting middleware on auth & gateway webhook endpoints",
      "Write integration tests for 7-role RBAC boundary enforcement",
      "Write integration tests for mobileMoney.adapter.ts timeout handling",
      "Write integration tests for ussdSms.adapter.ts multi-language responses",
      "Verify append-only constraint on Audit_Logs in PostgreSQL",
      "Run API contract verification against Safar_Backend/contract.json",
      "Test end-to-end Federal Manager provisioning from Developer Web",
      "Audit JWT secret rotation and CORS headers for web portals",
      "Benchmark /api/audit query latency under 10k rows",
      "Document Developer & Gateway API endpoints in Safar_Backend OpenAPI spec",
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
      "Set up 1440x900 Station Operator Web Figma workspace section",
      "Apply Safar Teal (#0F5C53) top bar and 240px sidebar structure",
      "Design Operator / Login screen with station assignment badge",
      "Design Operator / Terminal Dashboard KPI cards (Departures, Pending, Revenue)",
      "Design Trips & Capability Check table (Route, Plate, NID, Seats, Status)",
      "Design APR-2026-XXXX capability check & clearance modal dialog",
      "Design Pass/Fail vehicle & driver inspection checklist in APR modal",
      "Design Operator / Walk-in 2+2 Seat Grid (Free/Locked/Occupied/Selected)",
      "Design Walk-in Cash Checkout drawer with ETB total & receipt preview",
      "Design 10-minute seat lock countdown badge (Locked • 09:42) states",
      "Design Operator / Driver NID Registry lookup & onboarding modal",
      "Design Driver registration form (strictly Operator-only NID flow)",
      "Design Operator / Money Settlement & daily cash reconciliation view",
      "Design settlement receipt print preview and discrepancy warning state",
      "Add EN | AM | AO language switcher across all Operator screens",
      "Populate realistic Addis–Hawassa & Addis–Adama departure mocks",
      "Design empty states for zero scheduled departures at terminal",
      "Design error states for invalid NID format or expired seat lock",
      "Verify 4.5:1 contrast on seat grid numbers and status badges",
      "Align typography scale (22px page, 16px section, 13px mono IDs)",
      "Connect Figma prototype flow from Trips table to APR Slip modal",
      "Connect Walk-in Seat Grid selection flow to Cash Checkout confirmation",
      "Audit spacing & 1px #E2E8F0 borders across Operator frames",
      "Inspect peer Figma layout alignment with Design System guide",
      "Refine APR slip badge styling (#DCFCE7 / #166534)",
      "Update Station Operator mobile-tablet responsive frame checks",
      "Verify no 'Pay at Station' drift in shared components",
      "Finalize Station Operator Web Figma frames for engineering handoff",
    ],
    frontendTasks: [
      "Set up Safar_StationOperator_Web React + TypeScript layout & routes",
      "Build Operator LoginPage.tsx with terminal context selector",
      "Build persistent Operator sidebar with EN|AM|AO language switcher",
      "Build DashboardPage.tsx with terminal KPIs and live departure summary",
      "Build TripsPage.tsx departure table with status badges and search",
      "Implement APR capability check modal (APR-2026-XXXX slip preview)",
      "Add Pass/Fail vehicle capability validation form inside APR modal",
      "Build TicketingPage.tsx interactive 2+2 bus seat grid component",
      "Implement seat state indicators (Free, Locked, Occupied, Selected)",
      "Build Walk-in Cash Checkout summary & printable ticket confirmation",
      "Implement 10-minute lock countdown timer display on held seats",
      "Build DriverCheckInPage.tsx with Driver NID Registry search table",
      "Build Operator-only Driver NID registration drawer (no self-signup)",
      "Build daily Cash Settlement summary & operator handoff table",
      "Add mock ETB fare calculations for Addis–Hawassa/Bahir Dar/Adama",
      "Implement keyboard accessibility on 2+2 seat selection buttons",
      "Add empty and error states for failed capability checks",
      "Ensure JetBrains Mono tabular-nums on plate, NID, and ETB columns",
      "Verify responsive layout across desktop and tablet terminals",
      "Run ESLint and fix any React hook or TypeScript warnings",
      "Test complete Walk-in Ticketing & APR slip issuance flow",
      "Verify Vite production build succeeds cleanly",
      "Clean up shared UI components and prop types in Safar_StationOperator_Web",
      "Complete final frontend sign-off on Station Operator Web",
      // 4 Peer Cross-Check tasks (reviewing Bekalu Addisu's Safar_StationManager_Web)
      "Cross-check Bekalu's Safar_StationManager_Web: audit Safar color palette & badge consistency",
      "Cross-check Bekalu's Safar_StationManager_Web: test Red Flag Alert Banner & correction drawer",
      "Cross-check Bekalu's Safar_StationManager_Web: verify Operators & Drivers/Vehicles tables",
      "Cross-check Bekalu's Safar_StationManager_Web: confirm clean Vite build & no console errors",
    ],
    apiTasks: [
      "Implement GET /api/station-operators/dashboard terminal summary endpoint",
      "Implement GET /api/trips terminal departure list with route & status filters",
      "Implement POST /api/approvals capability check & APR-2026-XXXX issuance",
      "Implement POST /api/reservations walk-in seat hold with 10-min TTL",
      "Configure seatLock.job.ts background worker to expire stale seat locks",
      "Implement POST /api/reservations/checkout for walk-in cash ticketing",
      "Implement GET /api/drivers/nid/:nid Driver NID lookup endpoint",
      "Implement POST /api/drivers Operator-only driver registration endpoint",
      "Implement POST /api/station-operators/settlements daily cash reconciliation",
      "Add Zod validation for NID format and seat number arrays",
      "Wire LoginPage.tsx in Safar_StationOperator_Web to POST /api/auth/login",
      "Wire DashboardPage.tsx KPIs to GET /api/station-operators/dashboard",
      "Wire TripsPage.tsx & APR modal to /api/trips and /api/approvals",
      "Wire TicketingPage.tsx 2+2 seat grid to /api/reservations seat-lock API",
      "Wire Walk-in Cash Checkout to POST /api/reservations/checkout",
      "Wire DriverCheckInPage.tsx to /api/drivers/nid & POST /api/drivers",
      "Wire daily cash settlement view to /api/station-operators/settlements",
      "Handle 409 Conflict when two operators select the same seat concurrently",
      "Handle 400 validation error when capability check fails APR criteria",
      "Write unit tests for seatLock.job.ts expiration logic",
      "Write integration tests for walk-in cash reservation & APR issuance",
      "Verify RBAC restricts Operator endpoints to STATION_OPERATOR role",
      "Test concurrent seat locking under simulated load",
      "Verify ETB rounding and ticket reference ID generation",
      "Add request logging on all settlement and APR mutations",
      "Verify API response schemas match contract.json",
      "Test offline/timeout fallback error handling in TicketingPage",
      "Update Station Operator API docs with example payloads",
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
      "Create Station Manager Web 1440x900 section in shared Figma file",
      "Design Manager / Login screen with station oversight branding",
      "Design Station Oversight Dashboard with Red Flag Alert Banner",
      "Design KPI summary cards (Active Operators, Verified Vehicles, Flagged Trips)",
      "Design Manager / Operator Management table & status toggles",
      "Design Add Station Operator modal form with credential setup",
      "Design Manager / Driver & Vehicle Registry table with plate & NID",
      "Design Vehicle Capability inspection history & suspension modal",
      "Design Flagged Departure Correction Drawer with audit reason field",
      "Design Resolve / Escalate action states for unapproved departures",
      "Design Manager / Station Reports grid with date range picker",
      "Design CSV/PDF station summary export preview modal",
      "Design Flagged badge (#FEE2E2 / #991B1B) alert list rows",
      "Add EN | AM | AO switcher in Station Manager top navigation",
      "Populate realistic Mercato & Hawassa station mock records",
      "Design empty states for zero flagged trips and zero operators",
      "Design permission-denied and validation error states in modals",
      "Verify contrast >= 4.5:1 on Red Flag Alert Banner text",
      "Align table column spacing and tabular-nums formatting",
      "Connect Figma prototype from Red Flag Banner to Correction Drawer",
      "Connect Operator Management button to Add Operator modal",
      "Audit component consistency with Official Safar Color Palette",
      "Verify 1px #E2E8F0 borders without heavy drop shadows",
      "Standardize page naming (Manager / Screen Name) in Figma",
      "Review Station Manager mobile-tablet viewport adaptation",
      "Cross-check shared badge components across Web Portals",
      "Resolve QA & Documentation alignment notes on Manager screens",
      "Finalize Station Manager Web Figma frames for handoff",
    ],
    frontendTasks: [
      "Initialize Safar_StationManager_Web navigation and layout shell",
      "Build Station Manager LoginPage.tsx with role verification",
      "Build DashboardPage.tsx with Station Oversight KPIs",
      "Implement high-contrast Red Flag Alert Banner on DashboardPage.tsx",
      "Build OperatorsPage.tsx with Station Operator directory table",
      "Implement Add / Suspend Station Operator modal in OperatorsPage.tsx",
      "Build DriversVehiclesPage.tsx searchable Driver & Vehicle table",
      "Add vehicle capability status badges & plate number formatting",
      "Build ApprovalsPage.tsx listing pending & flagged departures",
      "Build Flagged Departure Correction Drawer with reason textarea",
      "Implement Resolve / Reject workflow actions in ApprovalsPage.tsx",
      "Build ReportsPage.tsx daily station revenue & departure metrics",
      "Add date-range filter and CSV export button in ReportsPage.tsx",
      "Add EN | AM | AO switcher across all Station Manager pages",
      "Implement accessible table headers and focus-visible states",
      "Add loading, empty, and error states for Flagged Trips",
      "Verify tabular-nums alignment for ETB amounts and trip counts",
      "Test keyboard navigation inside Correction Drawer & Operator modal",
      "Verify responsive layout at 1280px and 768px widths",
      "Run ESLint and TypeScript type-check across Safar_StationManager_Web",
      "Verify production Vite build completes without warnings",
      "Document Station Manager frontend routes and mock data structure",
      "Perform full UI regression pass across all 6 Station Manager pages",
      "Complete frontend delivery milestone for Safar_StationManager_Web",
      // 4 Peer Cross-Check tasks (reviewing Hire Bikila's Safar_RegionalManager_Web)
      "Cross-check Hire's Safar_RegionalManager_Web: audit #0F5C53 palette & sidebar layout",
      "Cross-check Hire's Safar_RegionalManager_Web: test StationsPage & Station Manager provisioning",
      "Cross-check Hire's Safar_RegionalManager_Web: verify RoutesPage corridors & Regional Flags",
      "Cross-check Hire's Safar_RegionalManager_Web: check Vite build, TS types, and empty states",
    ],
    apiTasks: [
      "Implement GET /api/station-managers/overview station KPIs & flag counts",
      "Implement GET /api/station-managers/operators list for current station",
      "Implement POST /api/station-managers/operators to create Station Operator",
      "Implement PATCH /api/station-managers/operators/:id status toggle",
      "Implement GET /api/vehicles station vehicle & capability registry endpoint",
      "Implement PATCH /api/vehicles/:id/capability update vehicle status",
      "Implement GET /api/approvals/flagged departures requiring manager review",
      "Implement POST /api/approvals/:id/correct flagged departure resolution",
      "Implement GET /api/reports/station daily station revenue & volume API",
      "Add RBAC guard ensuring Manager only accesses their assigned station",
      "Wire LoginPage.tsx in Safar_StationManager_Web to /api/auth/login",
      "Wire DashboardPage.tsx & Red Flag Banner to /api/station-managers/overview",
      "Wire OperatorsPage.tsx CRUD actions to /api/station-managers/operators",
      "Wire DriversVehiclesPage.tsx to /api/vehicles and /api/drivers",
      "Wire ApprovalsPage.tsx & Correction Drawer to /api/approvals/flagged",
      "Wire ReportsPage.tsx filters & export to /api/reports/station",
      "Write validation schemas for flagged departure correction notes",
      "Write integration tests for station-scoped RBAC isolation",
      "Write integration tests for Operator activation/deactivation flow",
      "Verify audit log records every flagged trip correction",
      "Test error handling when resolving an already-corrected departure",
      "Verify CSV report export headers and ETB totals",
      "Optimize SQL query for station drivers & vehicles search",
      "Verify API responses align with Safar_Backend/contract.json",
      "Test session expiration & re-authentication in Station Manager Web",
      "Document Station Manager API routes and status transitions",
      "Verify zero unhandled promise rejections in station-managers service",
      "Run end-to-end smoke test for Station Manager correction flow",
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
      "Set up Regional Manager Web 1440x900 section in shared Figma workspace",
      "Design Regional / Login screen with region selector metadata",
      "Design Regional Overview Dashboard with regional KPI cards",
      "Design Corridor & Route Utilization chart & table frame",
      "Design Regional / Stations directory table with capacity & status",
      "Design Create Station modal with region, city, and bay count",
      "Design Station Manager Provisioning modal & credential assignment",
      "Design Regional / Routes & Corridors fare/distance table",
      "Design Add/Edit Intercity Corridor modal (Addis–Hawassa, Addis–Bahir Dar)",
      "Design Regional / Compliance Flags & Approvals review table",
      "Design Regional Flag escalation & resolution side drawer",
      "Design Regional / Analytics & Corridor performance charts",
      "Design Regional CSV/PDF report export summary frame",
      "Add EN | AM | AO switcher across Regional Manager top bar",
      "Populate Oromia, Amhara, and Sidama corridor sample data",
      "Design empty & zero-flag compliance states for Regional view",
      "Design validation error states on Station & Route creation modals",
      "Verify contrast >= 4.5:1 across all Regional KPI & badge labels",
      "Standardize 240px sidebar and 8px card geometry per UI Guide",
      "Link Figma prototype between Stations list and Provision Manager modal",
      "Link Corridor Utilization rows to Regional Flag detail drawer",
      "Audit alignment of Regional Manager Web with Safar Design System",
      "Verify consistent semantic badges (Approved/Boarding/Flagged)",
      "Check JetBrains Mono tabular-nums on corridor revenue figures",
      "Inspect responsive table overflow patterns on 1280px screens",
      "Review backend data-contract alignment for Regional Figma screens",
      "Resolve design feedback from Group 15 Figma walkthrough",
      "Finalize Regional Manager Web Figma deliverables",
    ],
    frontendTasks: [
      "Scaffold Safar_RegionalManager_Web routes and layout components",
      "Build Regional LoginPage.tsx and authenticated sidebar shell",
      "Build DashboardPage.tsx Regional Overview KPIs & summary widgets",
      "Build Corridor & Route Utilization visualization in DashboardPage.tsx",
      "Build StationsPage.tsx regional bus stations directory table",
      "Implement Create Station modal and Station Manager provisioning modal",
      "Build RoutesPage.tsx intercity corridors table with distance & ETB fare",
      "Implement Create/Edit Corridor modal in RoutesPage.tsx",
      "Build ApprovalsPage.tsx Regional Compliance Flags table",
      "Implement flag inspection drawer and escalation actions",
      "Build ReportsPage.tsx Regional Analytics & corridor utilization export",
      "Add EN | AM | AO switcher and region header indicator",
      "Add search and status filters across Stations and Routes tables",
      "Implement accessible modal focus handling and keyboard navigation",
      "Add empty, loading, and error states for Regional Compliance Flags",
      "Verify tabular-nums alignment across corridor revenue columns",
      "Test multi-step Station + Station Manager provisioning flow",
      "Verify responsive behavior on 1280px and 390px viewports",
      "Run ESLint and TypeScript strict check on Safar_RegionalManager_Web",
      "Verify production Vite build with zero errors",
      "Audit API service layer interfaces for upcoming backend integration",
      "Add sample Ethiopian regional corridor mock fixtures",
      "Verify semantic status badge consistency across all 6 pages",
      "Complete final frontend QA on Safar_RegionalManager_Web",
      // 4 Peer Cross-Check tasks (reviewing Abel Tezare's Safar_FederalManager_Web)
      "Cross-check Abel's Safar_FederalManager_Web: audit Safar color system & typography",
      "Cross-check Abel's Safar_FederalManager_Web: verify 7 Ministry Reports grid & CSV/PDF UI",
      "Cross-check Abel's Safar_FederalManager_Web: test Official Fare (ETB) editor & Regional Provisioning",
      "Cross-check Abel's Safar_FederalManager_Web: check AuditLogsPage & clean TypeScript build",
    ],
    apiTasks: [
      "Audit & finalize Safar_Backend/prisma schema & contract.json exports",
      "Configure PostgreSQL connection pooling and db.ts health checks",
      "Implement GET /api/regional-managers/overview regional KPI aggregation",
      "Implement GET & POST /api/stations regional station CRUD endpoints",
      "Implement POST /api/regional-managers/station-managers provisioning API",
      "Implement GET & POST /api/routes intercity corridor management endpoints",
      "Implement PATCH /api/routes/:id corridor status & distance updates",
      "Implement tripFlag.job.ts scheduled compliance flag detection worker",
      "Implement GET /api/approvals/regional compliance flags & escalation API",
      "Implement GET /api/reports/regional corridor utilization & revenue API",
      "Enforce region-scoped RBAC isolation in regional-managers.service.ts",
      "Wire LoginPage.tsx in Safar_RegionalManager_Web to /api/auth/login",
      "Wire DashboardPage.tsx KPIs & corridor chart to /api/regional-managers/overview",
      "Wire StationsPage.tsx & Provisioning modal to /api/stations & /station-managers",
      "Wire RoutesPage.tsx corridor table & modal to /api/routes",
      "Wire ApprovalsPage.tsx flags list to /api/approvals/regional",
      "Wire ReportsPage.tsx to GET /api/reports/regional",
      "Write unit tests for tripFlag.job.ts overdue/unapproved flag rules",
      "Write integration tests for station & route creation validation",
      "Write integration tests for region-scoped RBAC boundary checks",
      "Verify Prisma migration & seed script compatibility on fresh Postgres",
      "Add composite database indexes on stations(regionId) and trips(routeId)",
      "Test concurrent tripFlag.job.ts execution idempotency",
      "Verify response pagination on /api/routes and /api/stations",
      "Review backend PRs across all 6 teammates for contract consistency",
      "Benchmark regional aggregation queries under 50ms target",
      "Update Safar_Backend deployment env docs and Prisma build scripts",
      "Run full Safar_Backend typecheck and route smoke suite",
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
      "Create Federal Manager Web 1440x900 workspace section in Figma",
      "Design Federal / Login screen with Ministry of Logistics crest",
      "Design National MoL Dashboard with country-wide corridor & revenue KPIs",
      "Design Regional Manager Provisioning table & onboarding modal",
      "Design Official Fare (ETB) Editor table with per-corridor tariff inputs",
      "Design Fare change confirmation modal with effective-date warning",
      "Design 7 Ministry Reports Grid (Operations, Revenue, Safety, Audit, etc.)",
      "Design Ministry Report preview modal with CSV/PDF export actions",
      "Design Federal / Flagged Trips national compliance monitoring table",
      "Design Flagged Trip inspection modal with station & operator details",
      "Design Federal / Immutable Audit Log table with tamper-proof indicator",
      "Design Audit Log filter bar (Role, Actor, Entity, Date Range)",
      "Add EN | AM | AO language switcher on Federal Manager top bar",
      "Populate realistic national corridor tariffs (Addis–Hawassa 650 ETB, etc.)",
      "Design empty & zero-violation states for Flagged Trips",
      "Design invalid-fare validation states in Official Fare Editor",
      "Verify WCAG AA contrast on Ministry Reports cards and status pills",
      "Align typography and JetBrains Mono ETB fare columns",
      "Link Figma prototype between National Overview and 7 Ministry Reports",
      "Link Official Fare Editor button to Confirmation modal",
      "Verify 1px #E2E8F0 borders and 240px sidebar consistency",
      "Audit Federal Manager screens against SDS 7-role RBAC matrix",
      "Add security & audit-trail annotations to Federal Figma frames",
      "Check responsive behavior on 1280px Ministry workstation displays",
      "Cross-check Ministry of Logistics logo placement across Federal screens",
      "Resolve visual alignment notes from Group 15 review",
      "Verify no custom off-palette colors in Federal Figma styles",
      "Finalize Federal Manager Web Figma deliverables",
    ],
    frontendTasks: [
      "Scaffold Safar_FederalManager_Web layout, sidebar, and route guard",
      "Build Federal LoginPage.tsx with MoL portal branding",
      "Build DashboardPage.tsx and NationalOverviewPage.tsx KPI grids",
      "Build Regional Manager account provisioning modal & table",
      "Build Official Fare (ETB) Editor with inline tariff validation",
      "Add confirmation dialog before publishing national ETB fare changes",
      "Build MinistryReportsPage.tsx displaying all 7 Ministry Report cards",
      "Implement CSV & printable PDF export generators in MinistryReportsPage.tsx",
      "Build FlaggedTripsPage.tsx national compliance flags table & filters",
      "Implement Flagged Trip detail modal with station/regional context",
      "Build AuditLogsPage.tsx read-only immutable audit log table",
      "Add multi-facet filters (Role, Action, Date) to AuditLogsPage.tsx",
      "Add EN | AM | AO switcher across Federal Manager Web top bar",
      "Implement accessible sortable tables with focus-visible outlines",
      "Add loading skeletons, empty states, and error banners",
      "Verify JetBrains Mono tabular-nums on all ETB fare & report cells",
      "Test Official Fare Editor boundary checks (no negative/zero tariffs)",
      "Verify responsive layout at 1280px and 768px widths",
      "Run ESLint and TypeScript strict checks on Safar_FederalManager_Web",
      "Verify Vite production build succeeds with zero errors",
      "Audit XSS sanitization on CSV export and audit log descriptions",
      "Verify all 7 Ministry reports render accurate mock datasets",
      "Test navigation across all 6 Federal Manager pages",
      "Complete final frontend sign-off on Safar_FederalManager_Web",
      // 4 Peer Cross-Check tasks (reviewing Misganaw Habtamu's Safar_Passenger_Mobile)
      "Cross-check Misganaw's Safar_Passenger_Mobile: verify no 'Pay at Station' option exists",
      "Cross-check Misganaw's Safar_Passenger_Mobile: test interactive 2+2 seat map & 10m lock UI",
      "Cross-check Misganaw's Safar_Passenger_Mobile: verify *842# offline banner & EN/AM/AO toggle",
      "Cross-check Misganaw's Safar_Passenger_Mobile: run flutter analyze & verify My Tickets QR UI",
    ],
    apiTasks: [
      "Implement GET /api/federal-managers/overview national KPI aggregation API",
      "Implement POST /api/federal-managers/regional-managers provisioning endpoint",
      "Implement GET & PATCH /api/federal-managers/fares Official ETB Fare API",
      "Implement all 7 Ministry Report generators in reports.service.ts",
      "Implement GET /api/reports/ministry/:reportId with CSV/JSON formatters",
      "Implement GET /api/federal-managers/flagged-trips national compliance API",
      "Implement GET /api/audit/federal immutable audit log query endpoint",
      "Harden auth.schema.ts & auth.controller.ts against brute-force & invalid JWTs",
      "Verify rbac.middleware.ts blocks lower roles from Federal & Audit endpoints",
      "Wire LoginPage.tsx in Safar_FederalManager_Web to /api/auth/login",
      "Wire NationalOverviewPage.tsx to /api/federal-managers/overview",
      "Wire Official Fare Editor to PATCH /api/federal-managers/fares",
      "Wire MinistryReportsPage.tsx 7 report cards to /api/reports/ministry",
      "Wire FlaggedTripsPage.tsx to /api/federal-managers/flagged-trips",
      "Wire AuditLogsPage.tsx to /api/audit/federal",
      "Write security test suite verifying 7-role RBAC matrix (403 on unauthorized)",
      "Write validation tests for Official ETB Fare updates & audit trail logging",
      "Write integration tests for all 7 Ministry Reports data accuracy",
      "Verify SQL injection & input validation across all Zod schemas",
      "Verify immutable Audit_Logs rejects UPDATE and DELETE operations",
      "Test JWT expiration, refresh, and logout invalidation flows",
      "Audit password hashing & secret configuration in env.ts",
      "Verify CORS, Helmet headers, and error stack suppression in production",
      "Run security & data integrity regression suite across Safar_Backend",
      "Verify CSV export escaping against formula injection",
      "Test large audit-log pagination performance",
      "Document security verification checklist & API test report",
      "Sign off on Federal Manager API & backend security readiness",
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
      "Set up 390x844 Passenger Mobile section in shared Figma workspace",
      "Design Passenger / Splash & Onboarding with EN | AM | AO switcher",
      "Design Passenger / Login & Self-Registration screens",
      "Design Passenger / Search Trips screen with origin/destination & date",
      "Design *842# Offline USSD Fallback banner component for Search screen",
      "Design Trip Results cards (Departure time, Plate, Available seats, ETB fare)",
      "Design Passenger / Interactive 2+2 Seat Map screen",
      "Design 4 seat states (Free, Locked 10m, Occupied, Selected) in Figma",
      "Design 10-minute seat lock countdown banner (Locked • 09:42)",
      "Design Passenger / Mobile Money Checkout screen (Telebirr & CBE Birr)",
      "Verify 'Pay at Station' is strictly excluded from Passenger Checkout",
      "Design Payment Processing & Telebirr confirmation modal states",
      "Design Passenger / My Tickets screen with scannable QR ticket card",
      "Design Ticket Detail & Boarding Pass view with trip & seat summary",
      "Design Passenger / Profile, Language preference & Trip History screens",
      "Design empty states for zero matching trips on selected date",
      "Design error states for expired 10-minute seat lock & payment failure",
      "Verify >= 4.5:1 contrast on Transit Amber (#D97706) CTA buttons",
      "Ensure minimum 48px touch targets on seat grid and checkout CTAs",
      "Link Figma prototype: Search -> Results -> Seat Map -> Telebirr Checkout -> QR",
      "Verify Noto Sans Ethiopic Amharic label sizing on mobile top bars",
      "Check 8px card radii and 1px #E2E8F0 borders across mobile frames",
      "Add realistic Ethiopian routes (Addis–Hawassa 650 ETB) to mobile screens",
      "Audit bottom navigation bar icons & active states in Figma",
      "Review dark/high-glare readability for outdoor mobile ticketing",
      "Align Passenger Mobile components with Driver Mobile shared kit",
      "Address Group 15 review comments on seat-lock timer placement",
      "Finalize Passenger Mobile Figma frames for Flutter implementation",
    ],
    frontendTasks: [
      "Scaffold Safar_Passenger_Mobile Flutter project structure & theme",
      "Configure Safar Teal & Transit Amber Material theme + EN/AM/AO l10n",
      "Implement auth feature: Passenger Login & Registration screens",
      "Implement trips feature: Search Trips screen with route & date pickers",
      "Add *842# Offline USSD Fallback banner with copy/dial action",
      "Build Trip Results list with ETB fares and live seat availability",
      "Implement reservations feature: Interactive 2+2 Seat Map widget",
      "Render Free, Locked, Occupied, and Selected seat states clearly",
      "Implement 10-minute seat lock countdown timer during checkout",
      "Implement payments feature: Mobile Money Checkout (Telebirr & CBE Birr)",
      "Enforce rule: no 'Pay at Station' option in Passenger Mobile checkout",
      "Build Payment confirmation & receipt screen with reservation reference",
      "Build My Tickets screen with QR boarding pass rendering",
      "Implement profile feature: Passenger Profile, language switch & history",
      "Add empty state illustrations for no available buses on route",
      "Add expired lock & failed payment retry bottom sheets",
      "Verify 48px minimum tap targets on all seats and mobile buttons",
      "Test EN | AM | AO translation switching across all mobile screens",
      "Run flutter analyze and fix all lint warnings",
      "Run widget tests for Seat Map selection and Checkout validation",
      "Verify Android & Chrome web preview builds run cleanly",
      "Test complete happy-path Search -> Seat -> Telebirr -> QR flow",
      "Verify offline banner behavior when network is toggled off",
      "Complete final frontend QA on Safar_Passenger_Mobile",
      // 4 Peer Cross-Check tasks (reviewing Fita Alemayehu's Safar_Driver_Mobile)
      "Cross-check Fita's Safar_Driver_Mobile: audit Safar Teal/Amber theme & EN/AM/AO switcher",
      "Cross-check Fita's Safar_Driver_Mobile: test Outbound vs Return Demand Split cards",
      "Cross-check Fita's Safar_Driver_Mobile: verify Announce Intended Trip sheet & Manifest",
      "Cross-check Fita's Safar_Driver_Mobile: run flutter analyze & verify no self-signup exists",
    ],
    apiTasks: [
      "Implement GET /api/passengers/trips search endpoint by corridor & date",
      "Implement GET /api/trips/:id/seats live 2+2 seat map state endpoint",
      "Implement POST /api/reservations/hold passenger 10-min seat lock API",
      "Implement DELETE /api/reservations/:id/release seat unlock on cancel",
      "Implement POST /api/payments/initiate Telebirr/CBE Birr checkout API",
      "Implement POST /api/payments/webhook simulated Mobile Money callback",
      "Implement GET /api/passengers/tickets active & past QR ticket list",
      "Implement POST /api/passengers/register self-registration endpoint",
      "Implement *842# USSD trip search & booking integration in ussdSms.adapter.ts",
      "Block 'PAY_AT_STATION' payment method on Passenger API routes",
      "Wire Safar_Passenger_Mobile auth feature to /api/auth/login & /register",
      "Wire Search Trips screen to GET /api/passengers/trips",
      "Wire 2+2 Seat Map widget to /api/trips/:id/seats & /reservations/hold",
      "Wire Mobile Money Checkout to POST /api/payments/initiate & status polling",
      "Wire My Tickets QR screen to GET /api/passengers/tickets",
      "Wire Passenger Profile & history screen to /api/passengers/profile",
      "Handle 409 Conflict when seat is grabbed by walk-in or another passenger",
      "Handle 410 Gone when 10-minute seat lock expires before payment",
      "Write integration tests for Mobile Money webhook idempotency",
      "Write integration tests for seat lock TTL & payment confirmation",
      "Write tests verifying Passenger cannot access Driver/Operator endpoints",
      "Test *842# USSD SMS confirmation message formatting in EN/AM/AO",
      "Verify QR ticket payload signature & tampering resistance",
      "Test poor-network retry handling in Flutter API client",
      "Verify token refresh & secure storage in Safar_Passenger_Mobile",
      "Benchmark trip search response time with corridor filters",
      "Update Passenger & Payments API documentation",
      "Run end-to-end mobile-to-backend booking smoke test",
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
      "Set up 390x844 Driver Mobile section in shared Figma workspace",
      "Design Driver / Login screen with NID notice (Operator-provisioned only)",
      "Verify Driver self-registration is strictly omitted from Login screen",
      "Design Driver / Dashboard with Outbound vs Return Demand Split cards",
      "Design corridor demand heat indicators and queue position card",
      "Design Driver / Announce Intended Trip bottom sheet modal",
      "Design route, departure window, and vehicle selection controls in sheet",
      "Design Driver / My Trips screen with APR status & Boarding badges",
      "Design Driver / Passenger Manifest list with seat & check-in status",
      "Design Delay / Cancel Trip alert bottom sheet with reason selector",
      "Design Driver / Vehicle Capability & NID verification status card",
      "Design Driver / Earnings & Cash Settlement Summary screen",
      "Design settlement breakdown cards (Gross ETB, Commission, Net Payout)",
      "Design Driver / Profile & EN | AM | AO language switcher screen",
      "Design empty states for no announced trips or zero manifest passengers",
      "Design error state when vehicle fails APR capability check",
      "Verify >= 4.5:1 contrast on Driver Teal header and Demand cards",
      "Ensure >= 48px touch targets on all mobile bottom sheet actions",
      "Link Figma prototype: Dashboard -> Announce Trip Sheet -> My Trips",
      "Link My Trips card to Passenger Manifest & Delay/Cancel sheet",
      "Populate realistic Addis–Hawassa & Addis–Bahir Dar driver trips",
      "Align typography and JetBrains Mono ETB settlement numbers",
      "Check 1px #E2E8F0 borders and 8px card radii across frames",
      "Audit SRS functional requirements coverage on Driver Mobile screens",
      "Verify consistent semantic badges (Approved/Boarding/Flagged)",
      "Align shared mobile components with Passenger Mobile frames",
      "Address Group 15 walkthrough feedback on Demand Split clarity",
      "Finalize Driver Mobile Figma frames for Flutter development",
    ],
    frontendTasks: [
      "Scaffold Safar_Driver_Mobile Flutter project with Safar theme & l10n",
      "Implement auth feature: NID-provisioned Driver Login (no self-signup)",
      "Implement dashboard feature: Outbound vs Return Demand Split cards",
      "Add corridor queue & assigned vehicle readiness summary on dashboard",
      "Implement trips feature: Announce Intended Trip bottom sheet",
      "Add route, departure time, and confirmation validation in bottom sheet",
      "Build My Trips list showing APR approval & boarding status badges",
      "Build Passenger Manifest screen with seat numbers & boarding status",
      "Implement Delay / Cancel Trip alert modal with reason options",
      "Implement vehicle feature: Vehicle capability & inspection status view",
      "Implement earnings feature: Cash Settlement Summary & payout history",
      "Implement profile feature: Driver NID profile & EN/AM/AO switcher",
      "Add empty states for zero scheduled trips and empty manifest",
      "Add warning banner when vehicle is flagged or pending APR check",
      "Verify 48px tap targets across bottom sheets and action buttons",
      "Verify tabular-nums formatting on ETB settlement summaries",
      "Test EN | AM | AO localization across all Driver Mobile screens",
      "Run flutter analyze and resolve all analyzer hints",
      "Write widget tests for Announce Trip bottom sheet & Demand cards",
      "Test complete Driver Dashboard -> Announce Trip -> Manifest flow",
      "Verify Android emulator & Chrome preview builds run cleanly",
      "Audit SRS traceability for all Driver Mobile user stories",
      "Refine loading & error snackbars across Driver Mobile features",
      "Complete final frontend QA on Safar_Driver_Mobile",
      // 4 Peer Cross-Check tasks (reviewing Lemi Gobena's Safar_Developer_Web)
      "Cross-check Lemi's Safar_Developer_Web: audit #0F5C53 palette & EN|AM|AO switcher",
      "Cross-check Lemi's Safar_Developer_Web: test GatewayStatusPage (Telebirr & *842# cards)",
      "Cross-check Lemi's Safar_Developer_Web: verify UsersRbacPage provisioning & AuditLogsPage",
      "Cross-check Lemi's Safar_Developer_Web: confirm clean Vite build & SRS alignment",
    ],
    apiTasks: [
      "Implement POST /api/auth/driver-login NID-based authentication endpoint",
      "Implement GET /api/drivers/demand outbound vs return corridor demand API",
      "Implement POST /api/drivers/trips Announce Intended Trip endpoint",
      "Implement GET /api/drivers/trips driver's upcoming & past trips API",
      "Implement GET /api/drivers/trips/:id/manifest passenger manifest endpoint",
      "Implement PATCH /api/drivers/trips/:id/delay trip delay notification API",
      "Implement PATCH /api/drivers/trips/:id/cancel trip cancellation & flag API",
      "Implement GET /api/drivers/vehicle assigned vehicle & capability status API",
      "Implement GET /api/drivers/settlements cash settlement summary endpoint",
      "Block self-registration on Driver endpoints (Operator NID-only rule)",
      "Wire Safar_Driver_Mobile auth feature to /api/auth/driver-login",
      "Wire Dashboard Demand Split cards to GET /api/drivers/demand",
      "Wire Announce Intended Trip sheet to POST /api/drivers/trips",
      "Wire My Trips screen to GET /api/drivers/trips",
      "Wire Passenger Manifest screen to GET /api/drivers/trips/:id/manifest",
      "Wire Delay/Cancel alert sheet to PATCH /api/drivers/trips/:id/delay|cancel",
      "Wire Vehicle screen to GET /api/drivers/vehicle",
      "Wire Earnings & Settlements screen to GET /api/drivers/settlements",
      "Trigger SMS/USSD passenger alerts via ussdSms.adapter.ts on trip delay",
      "Write unit tests for outbound vs return demand aggregation math",
      "Write integration tests for Announce Trip & APR pending transition",
      "Write integration tests for Delay/Cancel audit log & notification hooks",
      "Verify RBAC restricts Driver endpoints strictly to DRIVER role",
      "Test edge case: Driver cannot announce trip with suspended vehicle",
      "Verify settlement payout calculations match completed reservations",
      "Test offline retry & token refresh in Safar_Driver_Mobile HTTP client",
      "Verify SRS requirement traceability for all Driver API endpoints",
      "Run end-to-end Driver trip announcement to manifest smoke suite",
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
    // Always include 2 peer cross-check tasks (indices 24, 25) + core frontend tasks
    const feTotal = FE_COUNTS[uIdx];
    const selectedFrontendTasks = [
      ...plan.frontendTasks.slice(0, feTotal - 2),
      ...plan.frontendTasks.slice(24, 26),
    ];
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
