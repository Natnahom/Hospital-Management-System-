import { Suspense } from "react";
import { requireRole } from "@/lib/rbac";
import { listScopedAppointments } from "@/modules/appointments/services/appointment.service";
import { PatientHistoryClient } from "./PatientHistoryClient";

async function PatientHistoryContent() {
  const session = await requireRole(["patient"]);
  const appointments = await listScopedAppointments(session.user);

  return <PatientHistoryClient initialAppointments={appointments} />;
}

export default function PatientHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <PatientHistoryContent />
    </Suspense>
  );
}
