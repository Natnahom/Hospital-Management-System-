import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { doctorProfiles } from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import { listScopedAppointments } from "@/modules/appointments/services/appointment.service";
import { DoctorQueueClient } from "./DoctorQueueClient";

async function DoctorPageContent() {
  const session = await requireRole(["doctor"]);

  const [profile] = await db
    .select({
      specialization: doctorProfiles.specialization,
      consultationRoom: doctorProfiles.consultationRoom,
    })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, session.user.id))
    .limit(1);

  if (!profile) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Your user account has the <strong>doctor</strong> role, but no doctor
        profile has been assigned yet. Ask an administrator to assign your
        department and consultation room.
      </div>
    );
  }

  const appointments = await listScopedAppointments(session.user);

  return (
    <DoctorQueueClient
      doctorName={session.user.name}
      specialization={profile.specialization}
      consultationRoom={profile.consultationRoom}
      initialAppointments={appointments}
    />
  );
}

export default function DoctorPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <DoctorPageContent />
    </Suspense>
  );
}
