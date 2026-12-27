import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck,
  ClipboardList,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSession, ROLE_DASHBOARD_PATHS } from "@/lib/rbac";

async function SessionActionBanner() {
  const session = await getSession();

  if (session) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50/80 p-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-teal-950">
              Signed in as {session.user.name}
            </span>
            <Badge variant="info" className="capitalize">
              {session.user.role}
            </Badge>
            {session.isMocked && (
              <Badge variant="warning">Dev Fallback Active</Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-teal-800">
            Jump straight into your role-scoped appointment workspace.
          </p>
        </div>
        <Button asChild>
          <Link href={ROLE_DASHBOARD_PATHS[session.user.role]}>
            Open {session.user.role} Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-white p-4">
      <div>
        <p className="text-sm font-semibold text-slate-900">
          Authentication Required
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Sign in via Group B&apos;s Better Auth portal or enable{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
            DEV_MOCK_ROLE
          </code>{" "}
          for local testing.
        </p>
      </div>
      <Button asChild>
        <Link href="/login">
          Sign In
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  );
}

const ROLE_CARDS = [
  {
    role: "Patient Portal",
    href: "/patient",
    icon: CalendarCheck,
    description:
      "Browse specialists by department, view real-time open slots, and book, reschedule, or cancel appointments.",
  },
  {
    role: "Doctor Workspace",
    href: "/doctor",
    icon: Stethoscope,
    description:
      "Manage daily patient queues, confirm or complete visits, record consultation notes, and set weekly hours.",
  },
  {
    role: "Receptionist Desk",
    href: "/receptionist",
    icon: ClipboardList,
    description:
      "Monitor the clinic master schedule, check in arriving patients, and book walk-in or phone appointments.",
  },
  {
    role: "Admin Console",
    href: "/admin",
    icon: Building2,
    description:
      "Configure hospital departments, clinical services, and doctor profiles, and review clinic-wide analytics.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50/60 via-background to-background">
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                CareGrid HMS
              </h1>
              <p className="text-xs text-slate-500">
                Hospital Appointment & Scheduling System (Group A)
              </p>
            </div>
          </div>
          <Badge variant="outline" className="gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            Better Auth + Drizzle RBAC
          </Badge>
        </div>

        <div className="mb-8 space-y-4">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Unified clinical scheduling with zero double-booking.
          </h2>
          <p className="max-w-2xl text-base text-slate-600">
            Role-scoped dashboards for patients, physicians, front-desk
            receptionists, and hospital administrators—backed by PostgreSQL
            transactional integrity and dynamic slot generation.
          </p>
        </div>

        <div className="mb-10">
          <Suspense
            fallback={
              <div className="h-20 animate-pulse rounded-xl border border-border bg-white" />
            }
          >
            <SessionActionBanner />
          </Suspense>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {ROLE_CARDS.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.role}
                className="transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{item.role}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={item.href}>
                      Enter Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
