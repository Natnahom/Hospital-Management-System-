import { NextRequest, NextResponse } from "next/server";
import { APPOINTMENT_STATUSES, type AppointmentStatus } from "@/db/schema/appointments";
import { requireApiRole } from "@/lib/rbac";
import {
  createAppointmentSchema,
  dateStringSchema,
} from "@/lib/validations/appointment.schema";
import {
  AppointmentServiceError,
  createAppointment,
  listScopedAppointments,
} from "@/modules/appointments/services/appointment.service";

export async function GET(request: NextRequest) {
  const authResult = await requireApiRole();
  if (authResult.errorResponse) return authResult.errorResponse;
  const { session } = authResult;

  const { searchParams } = request.nextUrl;
  const statusParam = searchParams.get("status");
  const dateParam = searchParams.get("date");
  const doctorId = searchParams.get("doctorId") ?? undefined;
  const patientId = searchParams.get("patientId") ?? undefined;

  let status: AppointmentStatus | undefined;
  if (statusParam && statusParam !== "ALL") {
    if (!(APPOINTMENT_STATUSES as readonly string[]).includes(statusParam)) {
      return NextResponse.json(
        { error: `Invalid status filter '${statusParam}'` },
        { status: 400 }
      );
    }
    status = statusParam as AppointmentStatus;
  }

  let date: string | undefined;
  if (dateParam) {
    const parsedDate = dateStringSchema.safeParse(dateParam);
    if (!parsedDate.success) {
      return NextResponse.json(
        { error: "Invalid date filter. Expected YYYY-MM-DD." },
        { status: 400 }
      );
    }
    date = parsedDate.data;
  }

  const appointments = await listScopedAppointments(session.user, {
    status,
    date,
    doctorId,
    patientId,
  });

  return NextResponse.json({ appointments });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiRole(["patient", "receptionist", "admin"]);
  if (authResult.errorResponse) return authResult.errorResponse;
  const { session } = authResult;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = createAppointmentSchema.safeParse(body);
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
    const appointment = await createAppointment(parsed.data, session.user);
    return NextResponse.json({ appointment }, { status: 201 });
  } catch (err) {
    if (err instanceof AppointmentServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("Failed to create appointment:", err);
    return NextResponse.json(
      { error: "Internal server error while creating appointment" },
      { status: 500 }
    );
  }
}
