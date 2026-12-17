# CareGrid HMS — Hospital Appointment Module (Group A)

Full-stack **Hospital Appointment System (Group A)** built with **Next.js (App Router)**, **TypeScript**, **PostgreSQL**, **Drizzle ORM**, **Zod**, **Tailwind CSS**, and **shadcn/ui** primitives, designed to integrate cleanly with **Group B's Better Auth & RBAC** module.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router — Server Components + API Route Handlers)
- **Language:** TypeScript (strict mode)
- **Database & ORM:** PostgreSQL 16 + Drizzle ORM (`drizzle-orm`, `postgres`)
- **Validation:** Zod (`zod`)
- **Auth Adapter (Group B Contract):** Better Auth (`better-auth`) via `src/lib/rbac.ts`
- **UI:** Tailwind CSS + Radix/shadcn-style UI primitives + Lucide Icons
- **Containerization:** Docker Compose (`postgres` + `app`)

---

## Local Setup & Commands

### 1. Start PostgreSQL & App with Docker Compose

```bash
cd hms
cp .env.example .env
docker compose up -d --build
```

Once Postgres is healthy, push the Drizzle schema and run the seed script:

```bash
docker compose exec app npx drizzle-kit push
docker compose exec app npm run db:seed
```

### 2. Local Node.js Development (with Postgres in Docker)

```bash
cd hms
cp .env.example .env
npm install

# Start only Postgres in Docker
docker compose up -d postgres

# Push Drizzle schema & seed sample hospital data
npm run db:push
npm run db:seed

# Start Next.js dev server
npm run dev
```

### Useful Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production build & TypeScript/Next.js checks |
| `npm run lint` | Run ESLint across `src/` |
| `npm run db:push` | Push Drizzle schema directly to PostgreSQL |
| `npm run db:generate` | Generate SQL migrations in `./drizzle` |
| `npm run db:migrate` | Apply generated migrations |
| `npm run db:seed` | Populate 1 Admin, 1 Receptionist, 3 Doctors, 2 Patients, departments, services, schedules & sample appointments |
| `npm run db:studio` | Open Drizzle Studio database browser |

---

## Testing All 4 Role Dashboards (Dev Fallback)

Before Group B merges `/login`, `/register`, and full Better Auth session cookies, set `DEV_MOCK_ROLE` in `.env` (already defaulted to `"patient"` in `.env.example`):

```env
DEV_MOCK_ROLE="patient" # patient | doctor | receptionist | admin
```

When `NODE_ENV !== "production"` and no Better Auth session cookie is present, `src/lib/rbac.ts` falls back to the seeded mock user for the selected role—and exposes a **Dev Role** selector in the dashboard top bar (`POST /api/dev/role`) so you can switch between all four roles immediately:

- **Patient (`/patient`):** Overview, doctor directory (`/patient/doctors`), booking modal, reschedule (`PENDING`), cancel, visit history (`/patient/history`)
- **Doctor (`/doctor`):** Today's queue & upcoming requests, confirm/reject/complete/no-show actions, consultation notes, weekly availability & slot duration manager (`/doctor/availability`)
- **Receptionist (`/receptionist`):** Clinic master schedule & check-in desk, filter by date/doctor/status, walk-in/phone booking on behalf of patients (`/receptionist/book`)
- **Admin (`/admin`):** Clinic-wide analytics & appointment overrides, doctor profile CRUD (`/admin/doctors`), departments & hospital services CRUD (`/admin/services`)

---

## Group A ↔ Group B Integration Contract

To prevent Git merge conflicts, Group A and Group B own strictly isolated directories and files:

### Owned by Group B (Do Not Overwrite from Group A)
- `src/lib/auth.ts` — Better Auth server instance (`auth.api.getSession`)
- `src/lib/auth-client.ts` — Better Auth React client
- `src/app/(auth)/*` — `/login`, `/register` routes
- `src/app/api/auth/[...all]/route.ts` — Better Auth catch-all handler
- `src/db/schema/auth.ts` — `user` (with `role`: `'patient' | 'doctor' | 'receptionist' | 'admin'`), `session`, `account`, `verification`

### Owned by Group A
- `src/db/schema/appointments.ts` — `departments`, `hospital_services`, `doctor_profiles`, `doctor_availability`, `appointments` (with partial unique index `appointments_no_double_booking_idx` preventing double-booking at the database level)
- `src/lib/validations/appointment.schema.ts` — Zod schemas for all appointment/schedule/admin payloads
- `src/modules/appointments/*` — `slot-engine.ts`, `appointment.service.ts`, components, types
- `src/app/(dashboard)/*` — Protected workspace shell & all 4 role dashboards
- `src/app/api/doctors/*`, `src/app/api/appointments/*`, `src/app/api/departments/*`, `src/app/api/users/*`

### Shared Adapter
- `src/lib/rbac.ts` calls `auth.api.getSession({ headers: await headers() })` and enforces `requireSession()`, `requireRole(allowedRoles)`, and `requireApiRole(allowedRoles)`. In production (`NODE_ENV === "production"`), `DEV_MOCK_ROLE` is disabled and real Better Auth sessions are strictly required.
