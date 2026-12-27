import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { doctorAvailability, doctorProfiles } from "@/db/schema";
import { requireApiRole } from "@/lib/rbac";
import { updateWeeklyAvailabilitySchema } from "@/lib/validations/appointment.schema";

const uuidSchema = z.string().uuid();

export async function GET(request: NextRequest) {
  const authResult = await requireApiRole(["doctor", "admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;
  const { session } = authResult;

  let targetDoctorId = request.nextUrl.searchParams.get("doctorId");

  if (session.user.role === "doctor") {
    const [ownProfile] = await db
      .select({ id: doctorProfiles.id })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, session.user.id))
      .limit(1);

    if (!ownProfile) {
      return NextResponse.json(
        { error: "No doctor profile is linked to your account." },
        { status: 404 }
      );
    }
    targetDoctorId = ownProfile.id;
  } else if (!targetDoctorId || !uuidSchema.safeParse(targetDoctorId).success) {
    return NextResponse.json(
      { error: "Valid doctorId query parameter is required for admin." },
      { status: 400 }
    );
  }

  const schedule = await db
    .select()
    .from(doctorAvailability)
    .where(eq(doctorAvailability.doctorId, targetDoctorId))
    .orderBy(asc(doctorAvailability.dayOfWeek), asc(doctorAvailability.startTime));

  return NextResponse.json({ doctorId: targetDoctorId, schedule });
}

export async function PUT(request: NextRequest) {
  const authResult = await requireApiRole(["doctor", "admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;
  const { session } = authResult;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateWeeklyAvailabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  let targetDoctorId = parsed.data.doctorId;

  if (session.user.role === "doctor") {
    const [ownProfile] = await db
      .select({ id: doctorProfiles.id })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, session.user.id))
      .limit(1);

    if (!ownProfile) {
      return NextResponse.json(
        { error: "No doctor profile is linked to your account." },
        { status: 404 }
      );
    }

    if (targetDoctorId && targetDoctorId !== ownProfile.id) {
      return NextResponse.json(
        { error: "Doctors can only update their own availability schedule." },
        { status: 403 }
      );
    }

    targetDoctorId = ownProfile.id;
  } else {
    if (!targetDoctorId) {
      return NextResponse.json(
        { error: "doctorId is required when updating availability as admin." },
        { status: 400 }
      );
    }

    const [docExists] = await db
      .select({ id: doctorProfiles.id })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.id, targetDoctorId))
      .limit(1);

    if (!docExists) {
      return NextResponse.json(
        { error: "Target doctor profile not found." },
        { status: 404 }
      );
    }
  }

  const updatedSchedule = await db.transaction(async (tx) => {
    await tx
      .delete(doctorAvailability)
      .where(eq(doctorAvailability.doctorId, targetDoctorId!));

    const inserted = await tx
      .insert(doctorAvailability)
      .values(
        parsed.data.schedule.map((slot) => ({
          doctorId: targetDoctorId!,
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
          slotDurationMinutes: slot.slotDurationMinutes,
          isActive: slot.isActive,
        }))
      )
      .returning();

    return inserted;
  });

  return NextResponse.json({
    doctorId: targetDoctorId,
    schedule: updatedSchedule,
  });
}
