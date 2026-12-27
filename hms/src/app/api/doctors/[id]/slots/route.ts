import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { doctorProfiles } from "@/db/schema";
import { requireApiRole } from "@/lib/rbac";
import { dateStringSchema } from "@/lib/validations/appointment.schema";
import {
  getDoctorSlotsForDate,
  getTodayDateString,
} from "@/modules/appointments/services/slot-engine";

const uuidSchema = z.string().uuid();

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiRole();
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid doctor ID" }, { status: 400 });
  }

  const dateParam =
    request.nextUrl.searchParams.get("date") ?? getTodayDateString();
  const parsedDate = dateStringSchema.safeParse(dateParam);

  if (!parsedDate.success) {
    return NextResponse.json(
      { error: "Invalid date query parameter. Expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  const [doctor] = await db
    .select({ id: doctorProfiles.id })
    .from(doctorProfiles)
    .where(eq(doctorProfiles.id, id))
    .limit(1);

  if (!doctor) {
    return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
  }

  const result = await getDoctorSlotsForDate(id, parsedDate.data);
  return NextResponse.json({
    doctorId: id,
    ...result,
  });
}
