import test from "node:test";
import assert from "node:assert/strict";
import {
  generateTimeSlotsFromSchedule,
  intervalsOverlap,
  isSlotInPast,
} from "../slot-engine";
import {
  createAppointmentSchema,
  updateWeeklyAvailabilitySchema,
} from "../../../../lib/validations/appointment.schema";

test("generateTimeSlotsFromSchedule slices intervals and tags booked slots", () => {
  const slots = generateTimeSlotsFromSchedule({
    dateStr: "2026-12-10",
    availabilities: [
      {
        startTime: "09:00",
        endTime: "11:00",
        slotDurationMinutes: 30,
        isActive: true,
      },
    ],
    bookedIntervals: [{ startTime: "09:30", endTime: "10:00" }],
    now: new Date(2026, 11, 1, 8, 0),
  });

  assert.equal(slots.length, 4);
  assert.deepEqual(slots, [
    { startTime: "09:00", endTime: "09:30", available: true },
    { startTime: "09:30", endTime: "10:00", available: false },
    { startTime: "10:00", endTime: "10:30", available: true },
    { startTime: "10:30", endTime: "11:00", available: true },
  ]);
});

test("generateTimeSlotsFromSchedule filters out past slots on today's date", () => {
  const now = new Date(2026, 11, 1, 10, 15); // Dec 1 2026, 10:15
  const slots = generateTimeSlotsFromSchedule({
    dateStr: "2026-12-01",
    availabilities: [
      {
        startTime: "09:00",
        endTime: "11:30",
        slotDurationMinutes: 30,
        isActive: true,
      },
    ],
    bookedIntervals: [],
    now,
  });

  assert.deepEqual(
    slots.map((s) => s.startTime),
    ["10:30", "11:00"]
  );
});

test("generateTimeSlotsFromSchedule returns empty for past dates", () => {
  const now = new Date(2026, 11, 1, 10, 15);
  const slots = generateTimeSlotsFromSchedule({
    dateStr: "2026-11-30",
    availabilities: [
      {
        startTime: "09:00",
        endTime: "17:00",
        slotDurationMinutes: 30,
        isActive: true,
      },
    ],
    bookedIntervals: [],
    now,
  });

  assert.equal(slots.length, 0);
  assert.equal(isSlotInPast("2026-11-30", "12:00", now), true);
  assert.equal(isSlotInPast("2026-12-01", "10:00", now), true);
  assert.equal(isSlotInPast("2026-12-01", "10:30", now), false);
});

test("intervalsOverlap detects partial and exact overlaps accurately", () => {
  assert.equal(intervalsOverlap("09:00", "09:30", "09:15", "09:45"), true);
  assert.equal(intervalsOverlap("09:00", "09:30", "09:30", "10:00"), false);
  assert.equal(intervalsOverlap("10:00", "10:30", "09:30", "10:00"), false);
});

test("Zod schemas validate appointment & weekly schedule constraints", () => {
  const validBooking = createAppointmentSchema.safeParse({
    doctorId: "11111111-1111-4111-8111-111111111111",
    appointmentDate: "2026-12-10",
    startTime: "09:30",
    reasonForVisit: "Annual checkup",
  });
  assert.equal(validBooking.success, true);

  const invalidBooking = createAppointmentSchema.safeParse({
    doctorId: "not-a-uuid",
    appointmentDate: "2026-02-31",
    startTime: "25:99",
    reasonForVisit: "Hi",
  });
  assert.equal(invalidBooking.success, false);

  const invalidSchedule = updateWeeklyAvailabilitySchema.safeParse({
    schedule: [
      {
        dayOfWeek: 1,
        startTime: "17:00",
        endTime: "09:00",
        slotDurationMinutes: 30,
        isActive: true,
      },
    ],
  });
  assert.equal(invalidSchedule.success, false);
});
