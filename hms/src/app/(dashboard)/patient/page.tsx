import { Suspense } from "react";
import { requireRole } from "@/lib/rbac";
import { listScopedAppointments } from "@/modules/appointments/services/appointment.service";
import { PatientOverviewClient } from "./PatientOverviewClient";

async function PatientOverviewContent() {
  const session = await requireRole(["patient"]);
  const appointments = await listScopedAppointments(session.user);

  return (
    <PatientOverviewClient
      patientName={session.user.name}
      initialAppointments={appointments}
    />
  );
}

export default function PatientPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <PatientOverviewContent />
    </Suspense>
  );
}
