import { and, asc, desc, eq, ne, notInArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  appointments,
  departments,
  doctorProfiles,
  user,
  type AppointmentStatus,
} from "@/db/schema";
import type { SessionUser } from "@/lib/rbac";
import type { AppointmentRecord } from "@/modules/appointments/types";
import {
  findMatchingScheduleSlot,
  intervalsOverlap,
  isSlotInPast,
} from "./slot-engine";

export class AppointmentServiceError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AppointmentServiceError";
    this.status = status;
  }
}

export interface CreateAppointmentInput {
  doctorId: string;
  appointmentDate: string;
  startTime: string;
  reasonForVisit: string;
  patientId?: string;
}

export interface UpdateAppointmentInput {
  status?: AppointmentStatus;
  appointmentDate?: string;
  startTime?: string;
  reasonForVisit?: string;
  consultationNotes?: string | null;
}

export interface ListAppointmentsFilter {
  status?: AppointmentStatus;
  date?: string;
  doctorId?: string;
  patientId?: string;
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code;
  const causeCode = (err as { cause?: { code?: string } }).cause?.code;
  return code === "23505" || causeCode === "23505";
}

export async function listScopedAppointments(
  actor: SessionUser,
  filters: ListAppointmentsFilter = {}
): Promise<AppointmentRecord[]> {
  const patientUser = alias(user, "patient_user");
  const doctorUser = alias(user, "doctor_user");
  const bookedByUser = alias(user, "booked_by_user");

  const conditions = [];

  if (actor.role === "patient") {
    conditions.push(eq(appointments.patientId, actor.id));
  } else if (actor.role === "doctor") {
    const [doctorProfile] = await db
      .select({ id: doctorProfiles.id })
      .from(doctorProfiles)
      .where(eq(doctorProfiles.userId, actor.id))
      .limit(1);

    if (!doctorProfile) {
      return [];
    }
    conditions.push(eq(appointments.doctorId, doctorProfile.id));
  } else if (filters.doctorId) {
    conditions.push(eq(appointments.doctorId, filters.doctorId));
  }

  if (
    filters.patientId &&
    (actor.role === "receptionist" || actor.role === "admin")
  ) {
    conditions.push(eq(appointments.patientId, filters.patientId));
  }

  if (filters.status) {
    conditions.push(eq(appointments.status, filters.status));
  }

  if (filters.date) {
    conditions.push(eq(appointments.appointmentDate, filters.date));
  }

  const rows = await db
    .select({
      id: appointments.id,
      patientId: appointments.patientId,
      patientName: patientUser.name,
      patientEmail: patientUser.email,
      patientPhone: patientUser.phone,
      doctorId: appointments.doctorId,
      doctorName: doctorUser.name,
      doctorSpecialization: doctorProfiles.specialization,
      consultationRoom: doctorProfiles.consultationRoom,
      consultationFee: doctorProfiles.consultationFee,
      departmentId: departments.id,
      departmentName: departments.name,
      bookedByUserId: appointments.bookedByUserId,
      bookedByName: bookedByUser.name,
      appointmentDate: appointments.appointmentDate,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      reasonForVisit: appointments.reasonForVisit,
      status: appointments.status,
      consultationNotes: appointments.consultationNotes,
      createdAt: appointments.createdAt,
      updatedAt: appointments.updatedAt,
    })
    .from(appointments)
    .innerJoin(patientUser, eq(appointments.patientId, patientUser.id))
    .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.id))
    .innerJoin(doctorUser, eq(doctorProfiles.userId, doctorUser.id))
    .innerJoin(departments, eq(doctorProfiles.departmentId, departments.id))
    .innerJoin(bookedByUser, eq(appointments.bookedByUserId, bookedByUser.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(appointments.appointmentDate), asc(appointments.startTime));

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function getAppointmentById(
  appointmentId: string
): Promise<AppointmentRecord | null> {
  const patientUser = alias(user, "patient_user");
  const doctorUser = alias(user, "doctor_user");
  const bookedByUser = alias(user, "booked_by_user");

  const [row] = await db
    .select({
      id: appointments.id,
      patientId: appointments.patientId,
      patientName: patientUser.name,
      patientEmail: patientUser.email,
      patientPhone: patientUser.phone,
      doctorId: appointments.doctorId,
      doctorName: doctorUser.name,
      doctorSpecialization: doctorProfiles.specialization,
      consultationRoom: doctorProfiles.consultationRoom,
      consultationFee: doctorProfiles.consultationFee,
      departmentId: departments.id,
      departmentName: departments.name,
      bookedByUserId: appointments.bookedByUserId,
      bookedByName: bookedByUser.name,
      appointmentDate: appointments.appointmentDate,
      startTime: appointments.startTime,
      endTime: appointments.endTime,
      reasonForVisit: appointments.reasonForVisit,
      status: appointments.status,
      consultationNotes: appointments.consultationNotes,
      createdAt: appointments.createdAt,
      updatedAt: appointments.updatedAt,
    })
    .from(appointments)
    .innerJoin(patientUser, eq(appointments.patientId, patientUser.id))
    .innerJoin(doctorProfiles, eq(appointments.doctorId, doctorProfiles.id))
    .innerJoin(doctorUser, eq(doctorProfiles.userId, doctorUser.id))
    .innerJoin(departments, eq(doctorProfiles.departmentId, departments.id))
    .innerJoin(bookedByUser, eq(appointments.bookedByUserId, bookedByUser.id))
    .where(eq(appointments.id, appointmentId))
    .limit(1);

  if (!row) return null;

  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Books a new appointment inside a Drizzle transaction with double-booking prevention.
 */
export async function createAppointment(
  input: CreateAppointmentInput,
  actor: SessionUser
): Promise<AppointmentRecord> {
  if (actor.role === "doctor") {
    throw new AppointmentServiceError(
      "Doctors cannot create patient bookings directly.",
      403
    );
  }

  const targetPatientId =
    actor.role === "patient" ? actor.id : input.patientId;

  if (!targetPatientId) {
    throw new AppointmentServiceError(
      "A patient must be selected when booking as receptionist or admin.",
      400
    );
  }

  if (isSlotInPast(input.appointmentDate, input.startTime)) {
    throw new AppointmentServiceError(
      "Cannot book an appointment in the past.",
      400
    );
  }

  try {
    const insertedId = await db.transaction(async (tx) => {
      const [doctor] = await tx
        .select({ id: doctorProfiles.id })
        .from(doctorProfiles)
        .where(eq(doctorProfiles.id, input.doctorId))
        .limit(1);

      if (!doctor) {
        throw new AppointmentServiceError("Selected doctor was not found.", 404);
      }

      const [patient] = await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, targetPatientId))
        .limit(1);

      if (!patient) {
        throw new AppointmentServiceError("Selected patient was not found.", 404);
      }

      const matchedSlot = await findMatchingScheduleSlot(
        tx,
        input.doctorId,
        input.appointmentDate,
        input.startTime
      );

      if (!matchedSlot) {
        throw new AppointmentServiceError(
          "The chosen time slot is not part of this doctor's active schedule.",
          400
        );
      }

      const doctorActiveOnDate = await tx
        .select({
          id: appointments.id,
          startTime: appointments.startTime,
          endTime: appointments.endTime,
        })
        .from(appointments)
        .where(
          and(
            eq(appointments.doctorId, input.doctorId),
            eq(appointments.appointmentDate, input.appointmentDate),
            notInArray(appointments.status, ["CANCELLED", "REJECTED"])
          )
        );

      const doctorConflict = doctorActiveOnDate.some((existing) =>
        intervalsOverlap(
          matchedSlot.startTime,
          matchedSlot.endTime,
          existing.startTime,
          existing.endTime
        )
      );

      if (doctorConflict) {
        throw new AppointmentServiceError(
          "This slot is already booked for the selected doctor.",
          409
        );
      }

      const patientActiveOnDate = await tx
        .select({
          id: appointments.id,
          startTime: appointments.startTime,
          endTime: appointments.endTime,
        })
        .from(appointments)
        .where(
          and(
            eq(appointments.patientId, targetPatientId),
            eq(appointments.appointmentDate, input.appointmentDate),
            notInArray(appointments.status, ["CANCELLED", "REJECTED"])
          )
        );

      const patientConflict = patientActiveOnDate.some((existing) =>
        intervalsOverlap(
          matchedSlot.startTime,
          matchedSlot.endTime,
          existing.startTime,
          existing.endTime
        )
      );

      if (patientConflict) {
        throw new AppointmentServiceError(
          "Patient already has an overlapping active appointment on this date.",
          409
        );
      }

      const [created] = await tx
        .insert(appointments)
        .values({
          patientId: targetPatientId,
          doctorId: input.doctorId,
          bookedByUserId: actor.id,
          appointmentDate: input.appointmentDate,
          startTime: matchedSlot.startTime,
          endTime: matchedSlot.endTime,
          reasonForVisit: input.reasonForVisit,
          status: "PENDING",
        })
        .returning({ id: appointments.id });

      return created.id;
    });

    const record = await getAppointmentById(insertedId);
    if (!record) {
      throw new AppointmentServiceError("Failed to retrieve created appointment.", 500);
    }
    return record;
  } catch (err) {
    if (err instanceof AppointmentServiceError) {
      throw err;
    }
    if (isPgUniqueViolation(err)) {
      throw new AppointmentServiceError(
        "This slot was just booked by another user. Please choose another time.",
        409
      );
    }
    throw err;
  }
}

/**
 * Updates appointment status, reschedules slot, or saves consultation notes
 * enforcing strict 4-role state transitions inside a transaction.
 */
export async function updateAppointment(
  appointmentId: string,
  input: UpdateAppointmentInput,
  actor: SessionUser
): Promise<AppointmentRecord> {
  const isReschedule =
    input.appointmentDate !== undefined && input.startTime !== undefined;

  try {
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(appointments)
        .where(eq(appointments.id, appointmentId))
        .limit(1);

      if (!existing) {
        throw new AppointmentServiceError("Appointment not found.", 404);
      }

      // Role-specific authorization and state transition enforcement
      if (actor.role === "patient") {
        if (existing.patientId !== actor.id) {
          throw new AppointmentServiceError(
            "You can only modify your own appointments.",
            403
          );
        }

        if (input.consultationNotes !== undefined) {
          throw new AppointmentServiceError(
            "Patients cannot edit consultation notes.",
            403
          );
        }

        if (input.status !== undefined) {
          if (input.status !== "CANCELLED") {
            throw new AppointmentServiceError(
              "Patients can only cancel their appointments.",
              403
            );
          }
          if (!["PENDING", "CONFIRMED"].includes(existing.status)) {
            throw new AppointmentServiceError(
              `Cannot cancel an appointment with status '${existing.status}'.`,
              400
            );
          }
        }

        if (isReschedule && existing.status !== "PENDING") {
          throw new AppointmentServiceError(
            "Patients can only reschedule appointments while they are PENDING.",
            400
          );
        }
      } else if (actor.role === "doctor") {
        const [doctorProfile] = await tx
          .select({ id: doctorProfiles.id })
          .from(doctorProfiles)
          .where(eq(doctorProfiles.userId, actor.id))
          .limit(1);

        if (!doctorProfile || existing.doctorId !== doctorProfile.id) {
          throw new AppointmentServiceError(
            "You can only update appointments assigned to you.",
            403
          );
        }

        if (isReschedule || input.reasonForVisit !== undefined) {
          throw new AppointmentServiceError(
            "Doctors cannot reschedule or alter the patient's visit reason.",
            403
          );
        }

        if (input.status !== undefined && input.status !== existing.status) {
          const allowedDoctorTransitions: Record<
            AppointmentStatus,
            AppointmentStatus[]
          > = {
            PENDING: ["CONFIRMED", "REJECTED"],
            CONFIRMED: ["COMPLETED", "NO_SHOW"],
            REJECTED: [],
            COMPLETED: [],
            CANCELLED: [],
            NO_SHOW: [],
          };

          if (
            !allowedDoctorTransitions[existing.status].includes(input.status)
          ) {
            throw new AppointmentServiceError(
              `Doctors cannot transition status from '${existing.status}' to '${input.status}'.`,
              400
            );
          }
        }
      } else if (actor.role === "receptionist") {
        if (input.consultationNotes !== undefined) {
          throw new AppointmentServiceError(
            "Only doctors or admins can update clinical consultation notes.",
            403
          );
        }

        if (
          existing.status === "COMPLETED" &&
          (input.status !== undefined || isReschedule)
        ) {
          throw new AppointmentServiceError(
            "Completed appointments cannot be modified by receptionists.",
            400
          );
        }

        if (input.status !== undefined && input.status !== existing.status) {
          const allowedReceptionTransitions: Record<
            AppointmentStatus,
            AppointmentStatus[]
          > = {
            PENDING: ["CONFIRMED", "CANCELLED", "REJECTED"],
            CONFIRMED: ["COMPLETED", "NO_SHOW", "CANCELLED"],
            REJECTED: [],
            COMPLETED: [],
            CANCELLED: [],
            NO_SHOW: ["CONFIRMED", "CANCELLED"],
          };

          if (
            !allowedReceptionTransitions[existing.status].includes(input.status)
          ) {
            throw new AppointmentServiceError(
              `Invalid status transition from '${existing.status}' to '${input.status}'.`,
              400
            );
          }
        }

        if (
          isReschedule &&
          !["PENDING", "CONFIRMED"].includes(existing.status)
        ) {
          throw new AppointmentServiceError(
            `Cannot reschedule an appointment with status '${existing.status}'.`,
            400
          );
        }
      }
      // admin: full override authority on status, rescheduling, and notes

      let nextDate = existing.appointmentDate;
      let nextStart = existing.startTime;
      let nextEnd = existing.endTime;

      if (isReschedule) {
        const targetDate = input.appointmentDate!;
        const targetStart = input.startTime!;

        if (isSlotInPast(targetDate, targetStart)) {
          throw new AppointmentServiceError(
            "Cannot reschedule an appointment into the past.",
            400
          );
        }

        const matchedSlot = await findMatchingScheduleSlot(
          tx,
          existing.doctorId,
          targetDate,
          targetStart
        );

        if (!matchedSlot) {
          throw new AppointmentServiceError(
            "The chosen reschedule slot is outside this doctor's active schedule.",
            400
          );
        }

        const doctorConflicts = await tx
          .select({
            id: appointments.id,
            startTime: appointments.startTime,
            endTime: appointments.endTime,
          })
          .from(appointments)
          .where(
            and(
              eq(appointments.doctorId, existing.doctorId),
              eq(appointments.appointmentDate, targetDate),
              ne(appointments.id, existing.id),
              notInArray(appointments.status, ["CANCELLED", "REJECTED"])
            )
          );

        if (
          doctorConflicts.some((other) =>
            intervalsOverlap(
              matchedSlot.startTime,
              matchedSlot.endTime,
              other.startTime,
              other.endTime
            )
          )
        ) {
          throw new AppointmentServiceError(
            "The selected doctor already has a booking in that time slot.",
            409
          );
        }

        const patientConflicts = await tx
          .select({
            id: appointments.id,
            startTime: appointments.startTime,
            endTime: appointments.endTime,
          })
          .from(appointments)
          .where(
            and(
              eq(appointments.patientId, existing.patientId),
              eq(appointments.appointmentDate, targetDate),
              ne(appointments.id, existing.id),
              notInArray(appointments.status, ["CANCELLED", "REJECTED"])
            )
          );

        if (
          patientConflicts.some((other) =>
            intervalsOverlap(
              matchedSlot.startTime,
              matchedSlot.endTime,
              other.startTime,
              other.endTime
            )
          )
        ) {
          throw new AppointmentServiceError(
            "Patient already has another active appointment during that time slot.",
            409
          );
        }

        nextDate = targetDate;
        nextStart = matchedSlot.startTime;
        nextEnd = matchedSlot.endTime;
      }

      await tx
        .update(appointments)
        .set({
          appointmentDate: nextDate,
          startTime: nextStart,
          endTime: nextEnd,
          status: input.status ?? existing.status,
          reasonForVisit: input.reasonForVisit ?? existing.reasonForVisit,
          consultationNotes:
            input.consultationNotes !== undefined
              ? input.consultationNotes
              : existing.consultationNotes,
          updatedAt: new Date(),
        })
        .where(eq(appointments.id, appointmentId));
    });

    const updated = await getAppointmentById(appointmentId);
    if (!updated) {
      throw new AppointmentServiceError("Appointment not found after update.", 404);
    }
    return updated;
  } catch (err) {
    if (err instanceof AppointmentServiceError) {
      throw err;
    }
    if (isPgUniqueViolation(err)) {
      throw new AppointmentServiceError(
        "The target slot is already booked. Please choose another slot.",
        409
      );
    }
    throw err;
  }
}
