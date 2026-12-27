import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/rbac";
import { updateAppointmentSchema } from "@/lib/validations/appointment.schema";
import {
  AppointmentServiceError,
  updateAppointment,
} from "@/modules/appointments/services/appointment.service";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiRole();
  if (authResult.errorResponse) return authResult.errorResponse;
  const { session } = authResult;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid appointment ID" },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const appointment = await updateAppointment(id, parsed.data, session.user);
    return NextResponse.json({ appointment });
  } catch (err) {
    if (err instanceof AppointmentServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Failed to update appointment:", err);
    return NextResponse.json(
      { error: "Internal server error while updating appointment" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiRole(["patient", "receptionist", "admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;
  const { session } = authResult;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid appointment ID" },
      { status: 400 }
    );
  }

  try {
    const appointment = await updateAppointment(
      id,
      { status: "CANCELLED" },
      session.user
    );
    return NextResponse.json({ appointment });
  } catch (err) {
    if (err instanceof AppointmentServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Failed to cancel appointment:", err);
    return NextResponse.json(
      { error: "Internal server error while cancelling appointment" },
      { status: 500 }
    );
  }
}
