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
import type {
  DoctorSummary,
  PatientSummary,
} from "@/modules/appointments/types";
import { WalkInBookingClient } from "./WalkInBookingClient";

async function ReceptionistBookContent() {
  await requireRole(["receptionist", "admin"]);

  const [patientRows, doctorRows, availRows] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      })
      .from(user)
      .where(eq(user.role, "patient"))
      .orderBy(asc(user.name)),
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

  const patients: PatientSummary[] = patientRows;

  return <WalkInBookingClient patients={patients} doctors={doctors} />;
}

export default function ReceptionistBookPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <ReceptionistBookContent />
    </Suspense>
  );
}
