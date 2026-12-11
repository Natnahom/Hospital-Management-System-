import { Suspense } from "react";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  departments,
  doctorProfiles,
  hospitalServices,
} from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import type {
  DepartmentRecord,
  HospitalServiceRecord,
} from "@/modules/appointments/types";
import { AdminServicesClient } from "./AdminServicesClient";

async function AdminServicesContent() {
  await requireRole(["admin"]);

  const [deptRows, serviceRows, docCounts] = await Promise.all([
    db.select().from(departments).orderBy(asc(departments.name)),
    db
      .select({
        id: hospitalServices.id,
        departmentId: hospitalServices.departmentId,
        departmentName: departments.name,
        name: hospitalServices.name,
        description: hospitalServices.description,
        durationMinutes: hospitalServices.durationMinutes,
        fee: hospitalServices.fee,
        isActive: hospitalServices.isActive,
        createdAt: hospitalServices.createdAt,
      })
      .from(hospitalServices)
      .innerJoin(departments, eq(hospitalServices.departmentId, departments.id))
      .orderBy(asc(departments.name), asc(hospitalServices.name)),
    db
      .select({
        departmentId: doctorProfiles.departmentId,
        count: sql<number>`count(*)::int`,
      })
      .from(doctorProfiles)
      .groupBy(doctorProfiles.departmentId),
  ]);

  const countMap = new Map(docCounts.map((c) => [c.departmentId, c.count]));
  const services: HospitalServiceRecord[] = serviceRows.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
  }));

  const svcByDept = new Map<string, HospitalServiceRecord[]>();
  for (const s of services) {
    const list = svcByDept.get(s.departmentId) ?? [];
    list.push(s);
    svcByDept.set(s.departmentId, list);
  }

  const deptRecords: DepartmentRecord[] = deptRows.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    createdAt: d.createdAt.toISOString(),
    doctorCount: countMap.get(d.id) ?? 0,
    services: svcByDept.get(d.id) ?? [],
  }));

  return (
    <AdminServicesClient
      initialDepartments={deptRecords}
      initialServices={services}
    />
  );
}

export default function AdminServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-xl border border-border bg-white" />
      }
    >
      <AdminServicesContent />
    </Suspense>
  );
}
