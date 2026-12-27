import { NextRequest, NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  departments,
  doctorProfiles,
  hospitalServices,
} from "@/db/schema";
import { requireApiRole } from "@/lib/rbac";
import {
  createDepartmentSchema,
  createHospitalServiceSchema,
  updateDepartmentSchema,
  updateHospitalServiceSchema,
} from "@/lib/validations/appointment.schema";
import type {
  DepartmentRecord,
  HospitalServiceRecord,
} from "@/modules/appointments/types";

const uuidSchema = z.string().uuid();

export async function GET() {
  const authResult = await requireApiRole();
  if (authResult.errorResponse) return authResult.errorResponse;

  const [deptRows, serviceRows, doctorCounts] = await Promise.all([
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

  const countMap = new Map<string, number>();
  for (const c of doctorCounts) {
    countMap.set(c.departmentId, c.count);
  }

  const servicesFormatted: HospitalServiceRecord[] = serviceRows.map((s) => ({
    ...s,
    createdAt: s.createdAt.toISOString(),
  }));

  const servicesByDept = new Map<string, HospitalServiceRecord[]>();
  for (const s of servicesFormatted) {
    const list = servicesByDept.get(s.departmentId) ?? [];
    list.push(s);
    servicesByDept.set(s.departmentId, list);
  }

  const departmentList: DepartmentRecord[] = deptRows.map((d) => ({
    id: d.id,
    name: d.name,
    description: d.description,
    createdAt: d.createdAt.toISOString(),
    doctorCount: countMap.get(d.id) ?? 0,
    services: servicesByDept.get(d.id) ?? [],
  }));

  return NextResponse.json({
    departments: departmentList,
    services: servicesFormatted,
  });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiRole(["admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const kind =
    typeof body === "object" && body !== null && "kind" in body
      ? (body as { kind?: string }).kind
      : "department";

  if (kind === "service") {
    const parsed = createHospitalServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const [dept] = await db
      .select({ id: departments.id })
      .from(departments)
      .where(eq(departments.id, parsed.data.departmentId))
      .limit(1);

    if (!dept) {
      return NextResponse.json(
        { error: "Department not found." },
        { status: 404 }
      );
    }

    const [service] = await db
      .insert(hospitalServices)
      .values({
        departmentId: parsed.data.departmentId,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        durationMinutes: parsed.data.durationMinutes,
        fee: parsed.data.fee,
        isActive: parsed.data.isActive,
      })
      .returning();

    return NextResponse.json({ service }, { status: 201 });
  }

  const parsed = createDepartmentSchema.safeParse({
    ...(typeof body === "object" && body !== null ? body : {}),
    kind: "department",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select({ id: departments.id })
    .from(departments)
    .where(eq(departments.name, parsed.data.name))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: `Department '${parsed.data.name}' already exists.` },
      { status: 409 }
    );
  }

  const [department] = await db
    .insert(departments)
    .values({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
    })
    .returning();

  return NextResponse.json({ department }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const authResult = await requireApiRole(["admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const kind =
    typeof body === "object" && body !== null && "kind" in body
      ? (body as { kind?: string }).kind
      : "department";

  if (kind === "service") {
    const parsed = updateHospitalServiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { id, kind: _kind, ...updates } = parsed.data;
    void _kind;

    const [service] = await db
      .update(hospitalServices)
      .set(updates)
      .where(eq(hospitalServices.id, id))
      .returning();

    if (!service) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }

    return NextResponse.json({ service });
  }

  const parsed = updateDepartmentSchema.safeParse({
    ...(typeof body === "object" && body !== null ? body : {}),
    kind: "department",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const { id, kind: _kind, ...updates } = parsed.data;
  void _kind;

  const [department] = await db
    .update(departments)
    .set(updates)
    .where(eq(departments.id, id))
    .returning();

  if (!department) {
    return NextResponse.json(
      { error: "Department not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ department });
}

export async function DELETE(request: NextRequest) {
  const authResult = await requireApiRole(["admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;

  const kind = request.nextUrl.searchParams.get("kind") ?? "department";
  const id = request.nextUrl.searchParams.get("id") ?? "";

  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  if (kind === "service") {
    const [deleted] = await db
      .delete(hospitalServices)
      .where(eq(hospitalServices.id, id))
      .returning({ id: hospitalServices.id });

    if (!deleted) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }
    return NextResponse.json({ deletedId: deleted.id });
  }

  const [linkedDoctor] = await db
    .select({ id: doctorProfiles.id })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.departmentId, id))
    .limit(1);

  if (linkedDoctor) {
    return NextResponse.json(
      {
        error:
          "Cannot delete department while doctors are assigned to it. Reassign doctors first.",
      },
      { status: 409 }
    );
  }

  const [deleted] = await db
    .delete(departments)
    .where(eq(departments.id, id))
    .returning({ id: departments.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Department not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deletedId: deleted.id });
}
