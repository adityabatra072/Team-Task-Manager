# Team Task Manager

A full-stack team collaboration platform for managing projects and tasks with role-based access control. Teams can create projects, invite members with admin or member roles per project, assign tasks with priorities and due dates, and track progress across a unified dashboard.

**Live URL:** https://team-task-manager-web-production-d532.up.railway.app

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Authentication:** JWT in httpOnly cookies (`jose`), bcrypt password hashing
- **UI:** Tailwind CSS, Radix UI primitives, `next-themes`, Sonner
- **Validation:** Zod (shared between API and forms)
- **Testing:** Vitest
- **Deployment:** Railway

## Features

- **Authentication** — email/password signup and login with secure, stateless JWT sessions.
- **Projects** — create projects, with automatic admin assignment to the creator. Users only see projects they belong to.
- **Per-project roles** — the same user can be Admin of one project and Member of another. Roles are stored on the membership row, not the user.
- **Member management** — admins add registered users by email, change roles, and remove members. The system prevents a project from losing its last admin.
- **Tasks** — title, description, due date, priority (Low/Medium/High), and status (To Do / In Progress / Done). Admins manage all tasks; members update the status of tasks assigned to them.
- **Dashboard** — total tasks, breakdown by status, overdue tasks, and per-project task distribution.
- **UX** — light and dark themes, toast notifications, accessible confirmation dialogs.

## Getting Started

### Prerequisites

- Node.js 20 or later
- PostgreSQL 14 or later

A quick Postgres instance via Docker:

```bash
docker run --name ttm-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
```

### Setup

```bash
npm install

cp .env.example .env
# Set DATABASE_URL and JWT_SECRET in .env
# Generate a JWT secret with: openssl rand -base64 48

npx prisma migrate dev
npm run db:seed
npm run dev
```

The app runs at http://localhost:3000.

## Environment Variables

| Name | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Signing key for session tokens (32+ bytes) |
| `DATABASE_URL_TEST` | Tests | Connection string for the test database |
| `NODE_ENV` | No | `production` on Railway; defaults to `development` |

## Demo Accounts

Available after running `npm run db:seed`:

| Email | Password | Role |
|---|---|---|
| `admin@demo.test` | `Password123!` | Admin of Website Redesign, Member of Internal Wiki |
| `member@demo.test` | `Password123!` | Member of Website Redesign, Admin of Internal Wiki |
| `alex@demo.test` | `Password123!` | Not a member of any project |

The inverted admin and member assignments across the two projects demonstrate per-project role scoping.

## API Reference

All endpoints return JSON. Errors are returned as `{ error, details? }` with the appropriate HTTP status code.

| Method | Path | Auth | Role | Purpose |
|---|---|---|---|---|
| POST | `/api/auth/signup` | Public | — | Create account |
| POST | `/api/auth/login` | Public | — | Sign in |
| POST | `/api/auth/logout` | Required | — | Sign out |
| GET | `/api/auth/me` | Required | — | Current user |
| GET | `/api/projects` | Required | — | List projects for user |
| POST | `/api/projects` | Required | — | Create project |
| GET | `/api/projects/[id]` | Required | Member | Project detail |
| PATCH | `/api/projects/[id]` | Required | Admin | Update project |
| DELETE | `/api/projects/[id]` | Required | Admin | Delete project |
| GET | `/api/projects/[id]/members` | Required | Member | List members |
| POST | `/api/projects/[id]/members` | Required | Admin | Add member |
| PATCH | `/api/projects/[id]/members/[userId]` | Required | Admin | Update role |
| DELETE | `/api/projects/[id]/members/[userId]` | Required | Admin | Remove member |
| GET | `/api/projects/[id]/tasks` | Required | Member | List tasks |
| POST | `/api/projects/[id]/tasks` | Required | Admin | Create task |
| GET | `/api/tasks/[id]` | Required | Member | Get task |
| PATCH | `/api/tasks/[id]` | Required | Admin or assignee | Update task |
| DELETE | `/api/tasks/[id]` | Required | Admin | Delete task |
| GET | `/api/dashboard` | Required | — | Aggregated statistics |

### Authorization Rules

- **Task updates:** Admins may update any field; assignees may update only the `status` field. The strict Zod schema returns `400` if an assignee sends any other key.
- **Admin invariant:** Removing or demoting the last admin of a project returns `400`.

## Deployment (Railway)

1. In the Railway dashboard, add a **PostgreSQL** database plugin.
2. Deploy a new service from this GitHub repository. Railway detects Next.js automatically via Nixpacks.
3. Set the service environment variables:
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `JWT_SECRET` = output of `openssl rand -base64 48`
4. Push to the main branch. Railway runs the build, executes `npx prisma migrate deploy` before starting (configured in `railway.json`), then launches the server.
5. From the Railway service shell, run `npm run db:seed` once to load demo data.

## Testing

```bash
# Set DATABASE_URL_TEST in .env to point at a dedicated test database
npm test
```

Tests cover authentication flow, project and task authorization, member management including the last-admin invariant, and dashboard aggregation.

## Project Structure

```
app/
  (auth)/                        Login and signup pages
  (app)/                         Authenticated pages (dashboard, projects)
  api/                           REST endpoints
components/
  ui/                            Tailwind UI primitives
  ...                            Feature components (task board, members panel, etc.)
lib/
  auth/                          Password, JWT, session, errors
  authz/project.ts               Per-project RBAC helpers
  schemas/                       Zod schemas
  api/with-errors.ts             API error-handling wrapper
  dashboard.ts                   Dashboard aggregation
  db.ts                          Prisma client singleton
prisma/
  schema.prisma                  Database schema
  seed.ts                        Seed script
tests/                           Vitest API tests
middleware.ts                    Authentication gate
railway.json                     Deployment configuration
```

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Generate Prisma client and build for production |
| `npm run start` | Run the production build |
| `npm run db:migrate` | Create and apply a development migration |
| `npm run db:deploy` | Apply pending migrations (used in production) |
| `npm run db:seed` | Load demo data |
| `npm run db:reset` | Reset the development database |
| `npm test` | Run the test suite |

## License

MIT
