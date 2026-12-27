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
  DepartmentRecord,
  DoctorSummary,
} from "@/modules/appointments/types";
import { AdminDoctorsClient } from "./AdminDoctorsClient";

async function AdminDoctorsContent() {
  await requireRole(["admin"]);

  const [doctorRows, availRows, deptRows, userRows] = await Promise.all([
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
    db.select().from(departments).orderBy(asc(departments.name)),
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
      .from(user)
      .orderBy(asc(user.name)),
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

  const departmentList: DepartmentRecord[] = deptRows.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    createdAt: d.createdAt.toISOString(),
    doctorCount: 0,
    services: [],
  }));

  return (
    <AdminDoctorsClient
      initialDoctors={doctors}
      departments={departmentList}
      allUsers={userRows}
    />
  );
}

export default function AdminDoctorsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <AdminDoctorsContent />
    </Suspense>
  );
}
