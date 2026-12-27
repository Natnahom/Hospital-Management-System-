import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * [Group A - Appointment Module Schema]
 */
export const APPOINTMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const appointmentStatusEnum = pgEnum(
  "appointment_status",
  APPOINTMENT_STATUSES
);

export const departments = pgTable("departments", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const hospitalServices = pgTable(
  "hospital_services",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    fee: integer("fee").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("hospital_services_department_idx").on(table.departmentId)]
);

export const doctorProfiles = pgTable(
  "doctor_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => departments.id, { onDelete: "restrict" }),
    specialization: text("specialization").notNull(),
    consultationRoom: text("consultation_room").notNull(),
    consultationFee: integer("consultation_fee").notNull(),
    bio: text("bio"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("doctor_profiles_department_idx").on(table.departmentId)]
);

export const doctorAvailability = pgTable(
  "doctor_availability",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(), // 0 (Sunday) - 6 (Saturday)
    startTime: text("start_time").notNull(), // "HH:mm"
    endTime: text("end_time").notNull(), // "HH:mm"
    slotDurationMinutes: integer("slot_duration_minutes").notNull().default(30),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [
    index("doctor_availability_doctor_day_idx").on(
      table.doctorId,
      table.dayOfWeek
    ),
  ]
);

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    doctorId: uuid("doctor_id")
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: "cascade" }),
    bookedByUserId: text("booked_by_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    appointmentDate: text("appointment_date").notNull(), // "YYYY-MM-DD"
    startTime: text("start_time").notNull(), // "HH:mm"
    endTime: text("end_time").notNull(), // "HH:mm"
    reasonForVisit: text("reason_for_visit").notNull(),
    status: appointmentStatusEnum("status").notNull().default("PENDING"),
    consultationNotes: text("consultation_notes"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("appointments_no_double_booking_idx")
      .on(table.doctorId, table.appointmentDate, table.startTime)
      .where(sql`${table.status} NOT IN ('CANCELLED', 'REJECTED')`),
    index("appointments_patient_date_idx").on(
      table.patientId,
      table.appointmentDate
    ),
    index("appointments_doctor_date_idx").on(
      table.doctorId,
      table.appointmentDate
    ),
  ]
);

// Drizzle Relations
export const departmentsRelations = relations(departments, ({ many }) => ({
  doctors: many(doctorProfiles),
  services: many(hospitalServices),
}));

export const hospitalServicesRelations = relations(
  hospitalServices,
  ({ one }) => ({
    department: one(departments, {
      fields: [hospitalServices.departmentId],
      references: [departments.id],
    }),
  })
);

export const doctorProfilesRelations = relations(
  doctorProfiles,
  ({ one, many }) => ({
    user: one(user, {
      fields: [doctorProfiles.userId],
      references: [user.id],
    }),
    department: one(departments, {
      fields: [doctorProfiles.departmentId],
      references: [departments.id],
    }),
    availability: many(doctorAvailability),
    appointments: many(appointments),
  })
);

export const doctorAvailabilityRelations = relations(
  doctorAvailability,
  ({ one }) => ({
    doctor: one(doctorProfiles, {
      fields: [doctorAvailability.doctorId],
      references: [doctorProfiles.id],
    }),
  })
);

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  patient: one(user, {
    fields: [appointments.patientId],
    references: [user.id],
    relationName: "patientAppointments",
  }),
  bookedBy: one(user, {
    fields: [appointments.bookedByUserId],
    references: [user.id],
    relationName: "bookedByAppointments",
  }),
  doctor: one(doctorProfiles, {
    fields: [appointments.doctorId],
    references: [doctorProfiles.id],
  }),
}));
