import { z } from "zod";
import { APPOINTMENT_STATUSES } from "@/db/schema/appointments";

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((val) => {
    const [year, month, day] = val.split("-").map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    return (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    );
  }, "Invalid calendar date");

export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be in HH:mm 24-hour format");

export const createAppointmentSchema = z.object({
  doctorId: z.string().uuid("Invalid doctor ID"),
  appointmentDate: dateStringSchema,
  startTime: timeStringSchema,
  reasonForVisit: z
    .string()
    .trim()
    .min(3, "Please provide a brief reason for your visit (at least 3 characters)")
    .max(500, "Reason for visit must be 500 characters or fewer"),
  patientId: z.string().min(1).optional(),
});

export const updateAppointmentSchema = z
  .object({
    status: z.enum(APPOINTMENT_STATUSES).optional(),
    appointmentDate: dateStringSchema.optional(),
    startTime: timeStringSchema.optional(),
    reasonForVisit: z.string().trim().min(3).max(500).optional(),
    consultationNotes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine(
    (data) =>
      (data.appointmentDate === undefined && data.startTime === undefined) ||
      (data.appointmentDate !== undefined && data.startTime !== undefined),
    {
      message:
        "Both appointmentDate and startTime must be provided when rescheduling",
      path: ["appointmentDate"],
    }
  );

export const availabilityEntrySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: timeStringSchema,
    endTime: timeStringSchema,
    slotDurationMinutes: z.number().int().min(10).max(120),
    isActive: z.boolean(),
  })
  .refine(
    (entry) => !entry.isActive || entry.startTime < entry.endTime,
    {
      message: "End time must be after start time for active days",
      path: ["endTime"],
    }
  );

export const updateWeeklyAvailabilitySchema = z.object({
  doctorId: z.string().uuid().optional(),
  schedule: z.array(availabilityEntrySchema).min(1).max(21),
});

export const createDoctorProfileSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  departmentId: z.string().uuid("Invalid department ID"),
  specialization: z.string().trim().min(2).max(120),
  consultationRoom: z.string().trim().min(1).max(60),
  consultationFee: z.coerce.number().int().min(0).max(100000),
  bio: z.string().trim().max(1000).optional().nullable(),
});

export const updateDoctorProfileSchema = z.object({
  departmentId: z.string().uuid("Invalid department ID").optional(),
  specialization: z.string().trim().min(2).max(120).optional(),
  consultationRoom: z.string().trim().min(1).max(60).optional(),
  consultationFee: z.coerce.number().int().min(0).max(100000).optional(),
  bio: z.string().trim().max(1000).optional().nullable(),
});

export const createDepartmentSchema = z.object({
  kind: z.literal("department").default("department"),
  name: z.string().trim().min(2, "Department name must be at least 2 characters").max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export const updateDepartmentSchema = z.object({
  kind: z.literal("department").default("department"),
  id: z.string().uuid("Invalid department ID"),
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional().nullable(),
});

export const createHospitalServiceSchema = z.object({
  kind: z.literal("service"),
  departmentId: z.string().uuid("Invalid department ID"),
  name: z.string().trim().min(2, "Service name must be at least 2 characters").max(120),
  description: z.string().trim().max(500).optional().nullable(),
  durationMinutes: z.coerce.number().int().min(5).max(240),
  fee: z.coerce.number().int().min(0).max(100000),
  isActive: z.boolean().optional().default(true),
});

export const updateHospitalServiceSchema = z.object({
  kind: z.literal("service"),
  id: z.string().uuid("Invalid service ID"),
  departmentId: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  durationMinutes: z.coerce.number().int().min(5).max(240).optional(),
  fee: z.coerce.number().int().min(0).max(100000).optional(),
  isActive: z.boolean().optional(),
});
