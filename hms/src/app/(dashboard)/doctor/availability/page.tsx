import { Suspense } from "react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { doctorAvailability, doctorProfiles } from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import { DoctorAvailabilityClient } from "./DoctorAvailabilityClient";

async function DoctorAvailabilityContent() {
  const session = await requireRole(["doctor"]);

  const [profile] = await db
    .select({ id: doctorProfiles.id })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, session.user.id))
    .limit(1);

  if (!profile) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        No doctor profile is linked to your account yet. Contact an
        administrator to create your profile.
      </div>
    );
  }

  const schedule = await db
    .select()
    .from(doctorAvailability)
    .where(eq(doctorAvailability.doctorId, profile.id))
    .orderBy(asc(doctorAvailability.dayOfWeek));

  return (
    <DoctorAvailabilityClient
      doctorId={profile.id}
      initialSchedule={schedule}
    />
  );
}

export default function DoctorAvailabilityPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <DoctorAvailabilityContent />
    </Suspense>
  );
}
