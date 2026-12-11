import { and, eq, notInArray } from "drizzle-orm";
import { db } from "@/db";
import { appointments, doctorAvailability } from "@/db/schema";
import type { TimeSlot } from "@/modules/appointments/types";

export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function getDayOfWeekFromDateString(dateStr: string): number {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).getDay();
}

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentMinutesOfDay(now: Date = new Date()): number {
  return now.getHours() * 60 + now.getMinutes();
}

export function isSlotInPast(
  dateStr: string,
  startTime: string,
  now: Date = new Date()
): boolean {
  const todayStr = getTodayDateString(now);
  if (dateStr < todayStr) {
    return true;
  }
  if (dateStr === todayStr) {
    return parseTimeToMinutes(startTime) <= getCurrentMinutesOfDay(now);
  }
  return false;
}

export function intervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const aStart = parseTimeToMinutes(startA);
  const aEnd = parseTimeToMinutes(endA);
  const bStart = parseTimeToMinutes(startB);
  const bEnd = parseTimeToMinutes(endB);
  return aStart < bEnd && bStart < aEnd;
}

export interface AvailabilityWindow {
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  isActive: boolean;
}

export interface BookedInterval {
  startTime: string;
  endTime: string;
}

/**
 * Pure slot generator used by both the API slot engine and transactional booking validation.
 */
export function generateTimeSlotsFromSchedule(params: {
  dateStr: string;
  availabilities: AvailabilityWindow[];
  bookedIntervals: BookedInterval[];
  now?: Date;
}): TimeSlot[] {
  const { dateStr, availabilities, bookedIntervals, now = new Date() } = params;
  const todayStr = getTodayDateString(now);

  if (dateStr < todayStr) {
    return [];
  }

  const isToday = dateStr === todayStr;
  const currentMinutes = getCurrentMinutesOfDay(now);
  const slotMap = new Map<string, TimeSlot>();

  for (const window of availabilities) {
    if (!window.isActive || window.slotDurationMinutes <= 0) {
      continue;
    }

    const startMin = parseTimeToMinutes(window.startTime);
    const endMin = parseTimeToMinutes(window.endTime);

    for (
      let cursor = startMin;
      cursor + window.slotDurationMinutes <= endMin;
      cursor += window.slotDurationMinutes
    ) {
      if (isToday && cursor <= currentMinutes) {
        continue;
      }

      const slotStart = formatMinutesToTime(cursor);
      const slotEnd = formatMinutesToTime(cursor + window.slotDurationMinutes);

      const isBooked = bookedIntervals.some((booking) =>
        intervalsOverlap(slotStart, slotEnd, booking.startTime, booking.endTime)
      );

      if (!slotMap.has(slotStart)) {
        slotMap.set(slotStart, {
          startTime: slotStart,
          endTime: slotEnd,
          available: !isBooked,
        });
      }
    }
  }

  return Array.from(slotMap.values()).sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  );
}

/**
 * Fetches availability and active appointments for a doctor on a given YYYY-MM-DD date,
 * returning all generated time slots tagged with `available: true | false`.
 */
export async function getDoctorSlotsForDate(
  doctorId: string,
  dateStr: string
): Promise<{ date: string; dayOfWeek: number; slots: TimeSlot[] }> {
  const dayOfWeek = getDayOfWeekFromDateString(dateStr);

  const [availabilities, activeAppointments] = await Promise.all([
    db
      .select()
      .from(doctorAvailability)
      .where(
        and(
          eq(doctorAvailability.doctorId, doctorId),
          eq(doctorAvailability.dayOfWeek, dayOfWeek),
          eq(doctorAvailability.isActive, true)
        )
      ),
    db
      .select({
        startTime: appointments.startTime,
        endTime: appointments.endTime,
      })
      .from(appointments)
      .where(
        and(
          eq(appointments.doctorId, doctorId),
          eq(appointments.appointmentDate, dateStr),
          notInArray(appointments.status, ["CANCELLED", "REJECTED"])
        )
      ),
  ]);

  const slots = generateTimeSlotsFromSchedule({
    dateStr,
    availabilities,
    bookedIntervals: activeAppointments,
  });

  return {
    date: dateStr,
    dayOfWeek,
    slots,
  };
}

/**
 * Verifies inside a DB/transaction context whether `startTime` is an exact slot
 * inside the doctor's active schedule for `dateStr`, and returns its computed `endTime`.
 */
export async function findMatchingScheduleSlot(
  executor: Pick<typeof db, "select">,
  doctorId: string,
  dateStr: string,
  startTime: string
): Promise<{ startTime: string; endTime: string } | null> {
  const dayOfWeek = getDayOfWeekFromDateString(dateStr);

  const availabilities = await executor
    .select()
    .from(doctorAvailability)
    .where(
      and(
        eq(doctorAvailability.doctorId, doctorId),
        eq(doctorAvailability.dayOfWeek, dayOfWeek),
        eq(doctorAvailability.isActive, true)
      )
    );

  const targetStart = parseTimeToMinutes(startTime);

  for (const window of availabilities) {
    const startMin = parseTimeToMinutes(window.startTime);
    const endMin = parseTimeToMinutes(window.endTime);

    for (
      let cursor = startMin;
      cursor + window.slotDurationMinutes <= endMin;
      cursor += window.slotDurationMinutes
    ) {
      if (cursor === targetStart) {
        return {
          startTime,
          endTime: formatMinutesToTime(cursor + window.slotDurationMinutes),
        };
      }
    }
  }

  return null;
}
