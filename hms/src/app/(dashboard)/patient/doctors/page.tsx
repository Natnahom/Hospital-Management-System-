import { Suspense } from "react";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  departments,
  doctorAvailability,
  doctorProfiles,
  user,
} from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import type {
  DepartmentRecord,
  DoctorSummary,
} from "@/modules/appointments/types";
import { DoctorDirectoryClient } from "./DoctorDirectoryClient";

async function PatientDoctorsContent() {
  await requireRole(["patient"]);

  const [doctorRows, availRows, deptRows, docCounts] = await Promise.all([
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
    db
      .select()
      .from(doctorAvailability)
      .orderBy(asc(doctorAvailability.dayOfWeek)),
    db.select().from(departments).orderBy(asc(departments.name)),
    db
      .select({
        departmentId: doctorProfiles.departmentId,
        count: sql<number>`count(*)::int`,
      })
      .from(doctorProfiles)
      .groupBy(doctorProfiles.departmentId),
  ]);

  const availMap = new Map<string, typeof availRows>();
  for (const row of availRows) {
    const list = availMap.get(row.doctorId) ?? [];
    list.push(row);
    availMap.set(row.doctorId, list);
  }

  const doctors: DoctorSummary[] = doctorRows.map((d) => ({
    ...d,
    availability: availMap.get(d.id) ?? [],
  }));

  const countMap = new Map(docCounts.map((c) => [c.departmentId, c.count]));
  const deptRecords: DepartmentRecord[] = deptRows.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    createdAt: d.createdAt.toISOString(),
    doctorCount: countMap.get(d.id) ?? 0,
    services: [],
  }));

  return (
    <DoctorDirectoryClient doctors={doctors} departments={deptRecords} />
  );
}

export default function PatientDoctorsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <PatientDoctorsContent />
    </Suspense>
  );
}
