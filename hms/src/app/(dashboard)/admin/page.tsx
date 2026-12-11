import { Suspense } from "react";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, doctorProfiles, hospitalServices } from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import { listScopedAppointments } from "@/modules/appointments/services/appointment.service";
import { AdminAnalyticsClient } from "./AdminAnalyticsClient";

async function AdminAnalyticsContent() {
  const session = await requireRole(["admin"]);

  const [appointments, [docCount], [deptCount], [svcCount]] = await Promise.all([
    listScopedAppointments(session.user),
    db.select({ count: sql<number>`count(*)::int` }).from(doctorProfiles),
    db.select({ count: sql<number>`count(*)::int` }).from(departments),
    db.select({ count: sql<number>`count(*)::int` }).from(hospitalServices),
  ]);

  return (
    <AdminAnalyticsClient
      initialAppointments={appointments}
      doctorCount={docCount?.count ?? 0}
      departmentCount={deptCount?.count ?? 0}
      serviceCount={svcCount?.count ?? 0}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <AdminAnalyticsContent />
    </Suspense>
  );
}
