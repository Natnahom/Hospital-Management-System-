import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { departments, doctorProfiles } from "@/db/schema";
import { requireApiRole } from "@/lib/rbac";
import { updateDoctorProfileSchema } from "@/lib/validations/appointment.schema";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiRole(["admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid doctor ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateDoctorProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  if (parsed.data.departmentId) {
    const [dept] = await db
      .select({ id: departments.id })
      .from(departments)
      .where(eq(departments.id, parsed.data.departmentId))
      .limit(1);

    if (!dept) {
      return NextResponse.json(
        { error: "Selected department does not exist." },
        { status: 404 }
      );
    }
  }

  const [updated] = await db
    .update(doctorProfiles)
    .set(parsed.data)
    .where(eq(doctorProfiles.id, id))
    .returning();

  if (!updated) {
    return NextResponse.json(
      { error: "Doctor profile not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ doctor: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiRole(["admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid doctor ID" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(doctorProfiles)
    .where(eq(doctorProfiles.id, id))
    .returning({ id: doctorProfiles.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Doctor profile not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deletedId: deleted.id });
}
