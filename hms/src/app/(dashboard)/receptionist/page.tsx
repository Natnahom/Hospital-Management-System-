import { Suspense } from "react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  departments,
  doctorAvailability,
  doctorProfiles,
  user,
} from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import { listScopedAppointments } from "@/modules/appointments/services/appointment.service";
import type { DoctorSummary } from "@/modules/appointments/types";
import { ReceptionistScheduleClient } from "./ReceptionistScheduleClient";

async function ReceptionistPageContent() {
  const session = await requireRole(["receptionist"]);

  const [appointments, doctorRows, availRows] = await Promise.all([
    listScopedAppointments(session.user),
    db
      .select({
        id: doctorProfiles.id,
        userId: doctorProfiles.userId,
        name: user.name,
        email: user.email,
        departmentId: departments.id,
        departmentName: departments.name,
        specialization: doctorProfiles.specialization,
        consultationRoom: doctorProfiles.consultationRoom,
        consultationFee: doctorProfiles.consultationFee,
        bio: doctorProfiles.bio,
      })
      .from(doctorProfiles)
      .innerJoin(user, eq(doctorProfiles.userId, user.id))
      .innerJoin(departments, eq(doctorProfiles.departmentId, departments.id))
      .orderBy(asc(user.name)),
    db.select().from(doctorAvailability),
  ]);

  const availMap = new Map<string, typeof availRows>();
  for (const a of availRows) {
    const list = availMap.get(a.doctorId) ?? [];
    list.push(a);
    availMap.set(a.doctorId, list);
  }

  const doctors: DoctorSummary[] = doctorRows.map((d) => ({
    ...d,
    availability: availMap.get(d.id) ?? [],
  }));

  return (
    <ReceptionistScheduleClient
      initialAppointments={appointments}
      doctors={doctors}
    />
  );
}

export default function ReceptionistPage() {
  return (
    <Suspense
      fallback={
        <div className="h-48 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <ReceptionistPageContent />
    </Suspense>
  );
}
