import { NextRequest, NextResponse } from "next/server";
import { asc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import {
  departments,
  doctorAvailability,
  doctorProfiles,
  user,
} from "@/db/schema";
import { requireApiRole } from "@/lib/rbac";
import { createDoctorProfileSchema } from "@/lib/validations/appointment.schema";
import type { DoctorSummary } from "@/modules/appointments/types";

export async function GET(request: NextRequest) {
  const authResult = await requireApiRole();
  if (authResult.errorResponse) return authResult.errorResponse;

  const { searchParams } = request.nextUrl;
  const departmentId = searchParams.get("departmentId")?.trim();
  const search = searchParams.get("search")?.trim();
  const specialization = searchParams.get("specialization")?.trim();

  const rows = await db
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
    .orderBy(asc(user.name));

  const allAvailability = await db
    .select()
    .from(doctorAvailability)
    .orderBy(asc(doctorAvailability.dayOfWeek), asc(doctorAvailability.startTime));

  const availByDoctor = new Map<string, typeof allAvailability>();
  for (const slot of allAvailability) {
    const list = availByDoctor.get(slot.doctorId) ?? [];
    list.push(slot);
    availByDoctor.set(slot.doctorId, list);
  }

  let result: DoctorSummary[] = rows.map((row) => ({
    ...row,
    availability: availByDoctor.get(row.id) ?? [],
  }));

  if (departmentId && departmentId !== "all") {
    result = result.filter((d) => d.departmentId === departmentId);
  }

  if (specialization) {
    const specLower = specialization.toLowerCase();
    result = result.filter((d) =>
      d.specialization.toLowerCase().includes(specLower)
    );
  }

  if (search) {
    const q = search.toLowerCase();
    result = result.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.departmentName.toLowerCase().includes(q) ||
        d.consultationRoom.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({ doctors: result });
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

  const parsed = createDoctorProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const [targetUser] = await db
    .select()
    .from(user)
    .where(eq(user.id, data.userId))
    .limit(1);

  if (!targetUser) {
    return NextResponse.json(
      { error: "Target user account was not found." },
      { status: 404 }
    );
  }

  const [dept] = await db
    .select()
    .from(departments)
    .where(eq(departments.id, data.departmentId))
    .limit(1);

  if (!dept) {
    return NextResponse.json(
      { error: "Selected department was not found." },
      { status: 404 }
    );
  }

  const [existingProfile] = await db
    .select({ id: doctorProfiles.id })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.userId, data.userId))
    .limit(1);

  if (existingProfile) {
    return NextResponse.json(
      { error: "This user already has an assigned doctor profile." },
      { status: 409 }
    );
  }

  const created = await db.transaction(async (tx) => {
    if (targetUser.role !== "doctor") {
      await tx
        .update(user)
        .set({ role: "doctor", updatedAt: new Date() })
        .where(eq(user.id, data.userId));
    }

    const [inserted] = await tx
      .insert(doctorProfiles)
      .values({
        userId: data.userId,
        departmentId: data.departmentId,
        specialization: data.specialization,
        consultationRoom: data.consultationRoom,
        consultationFee: data.consultationFee,
        bio: data.bio ?? null,
      })
      .returning();

    // Provide default Mon-Fri schedule so newly assigned doctors are immediately bookable
    await tx.insert(doctorAvailability).values(
      [1, 2, 3, 4, 5].map((dayOfWeek) => ({
        doctorId: inserted.id,
        dayOfWeek,
        startTime: "09:00",
        endTime: "17:00",
        slotDurationMinutes: 30,
        isActive: true,
      }))
    );

    return inserted;
  });

  return NextResponse.json({ doctor: created }, { status: 201 });
}

// Keep unused imports clean if needed
void ilike;
void or;
