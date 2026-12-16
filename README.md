# FlowBoard — Project & Task Management Platform

A full-stack project management platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma**, and **Neon PostgreSQL**, inspired by Jira and Trello.

## Core Capabilities

- **Single-Admin Task Authorship**: Only the single Workspace Admin (`ADMIN`) can create, edit, delete, and assign tasks or create projects. Team members (`MEMBER`) log in to see only the tasks assigned to them, move cards across workflow stages, complete subtasks, and post progress updates.
- **Trello & Jira Workspace**:
  - **Kanban Board** with 5 workflow columns (`Backlog`, `To Do`, `In Progress`, `In Review`, `Done`), drag-and-drop transitions, accessible status selectors, story points, priority badges, due-date alerts, and subtask progress bars.
  - **Sortable List View** with multi-column sorting (`Key`, `Task`, `Status`, `Priority`, `Points`, `Due Date`, `Assignee`).
  - **Task Detail Inspector** using native `<dialog>` with subtask checklists, file uploads, discussion threads, and activity history.
- **Task File Uploads (Cloudinary) & Dedicated Files Tab**:
  - Upload files directly when creating tasks or inside any task card (drag-and-drop or file picker, uploaded to Cloudinary with metadata stored in Neon PostgreSQL).
  - Dedicated **Uploaded Files** tab listing all accessible files across tasks with search, project/type filtering, inline image/PDF preview, download, and deletion controls.
- **Personal & Team Analytics Dashboard**:
  - Real-time KPIs (Completion Rate, Story Points Delivered, On-Time Delivery Rate, Overdue Count).
  - 6-week velocity chart, status breakdown, priority execution, and upcoming/overdue deadline queue.
  - Members see their Admin performance ratings & written feedback.
- **Admin User Rating Hub**:
  - Live per-member performance scorecards computed from PostgreSQL.
  - Admin can submit structured 1–5 star ratings (Overall, Quality, Timeliness, Communication) with sprint period labels and written feedback.

## Getting Started

1. Copy `.env.example` to `.env` and set your `DATABASE_URL` (Neon PostgreSQL), `JWT_SECRET`, and Cloudinary credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`):
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and push the Prisma schema:
   ```bash
   npm install
   npx prisma db push
   npm run db:seed
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## Team Accounts (SAFAR Group 15)

| Role | Name | Email | Password | Portal / Module |
| :--- | :--- | :--- | :--- | :--- |
| `ADMIN` (Sole Task Author & Rater) | Lemi Gobena | `lemi@safar.app` | `lemi123` | Developer Web & Admin |
| `MEMBER` | Olit Oljira | `olit@safar.app` | `olit123` | Station Operator Web |
| `MEMBER` | Bekalu Addisu | `bekalu@safar.app` | `bekalu123` | Station Manager Web |
| `MEMBER` | Hire Bikila | `hire@safar.app` | `hire123` | Regional Manager Web |
| `MEMBER` | Abel Tezare | `abel@safar.app` | `abel123` | Federal Manager Web |
| `MEMBER` | Misganaw Habtamu | `misganaw@safar.app` | `misganaw123` | Passenger Mobile |
| `MEMBER` | Fita Alemayehu | `fita@safar.app` | `fita123` | Driver Mobile |

All users can update their password anytime via the **Change Password** dialog (`POST /api/auth/change-password`).
