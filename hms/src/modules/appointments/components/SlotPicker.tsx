"use client";

import * as React from "react";
import { Clock, Loader2 } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { cn, formatDisplayDate } from "@/lib/utils";
import type { TimeSlot } from "@/modules/appointments/types";

interface SlotPickerProps {
  doctorId: string;
  selectedDate: string;
  selectedTime: string;
  onDateChange: (dateStr: string) => void;
  onTimeChange: (startTime: string) => void;
  activeDaysOfWeek?: number[];
  refreshKey?: number;
}

function getLocalTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function SlotPicker({
  doctorId,
  selectedDate,
  selectedTime,
  onDateChange,
  onTimeChange,
  activeDaysOfWeek,
  refreshKey = 0,
}: SlotPickerProps) {
  const requestKey = `${doctorId}|${selectedDate}|${refreshKey}`;
  const [fetchState, setFetchState] = React.useState<{
    key: string;
    slots: TimeSlot[];
    error: string | null;
  }>({
    key: "",
    slots: [],
    error: null,
  });

  const todayStr = React.useMemo(() => getLocalTodayString(), []);
  const loading = Boolean(doctorId && selectedDate) && fetchState.key !== requestKey;

  React.useEffect(() => {
    if (!doctorId || !selectedDate) return;

    let cancelled = false;

    fetch(
      `/api/doctors/${encodeURIComponent(doctorId)}/slots?date=${encodeURIComponent(selectedDate)}`
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error ?? "Failed to load time slots");
        }
        return data as { slots: TimeSlot[] };
      })
      .then((data) => {
        if (!cancelled) {
          setFetchState({
            key: requestKey,
            slots: data.slots,
            error: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFetchState({
            key: requestKey,
            slots: [],
            error: err instanceof Error ? err.message : "Could not load slots",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [doctorId, selectedDate, requestKey]);

  const { slots, error } = fetchState;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          1. Choose Date
        </p>
        <Calendar
          selectedDate={selectedDate}
          onSelectDate={(dateStr) => {
            onDateChange(dateStr);
            onTimeChange("");
          }}
          minDate={todayStr}
          activeDaysOfWeek={activeDaysOfWeek}
        />
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            2. Available Slots
          </p>
          <span className="text-xs text-slate-500">
            {formatDisplayDate(selectedDate)}
          </span>
        </div>

        <div className="min-h-[250px] rounded-xl border border-border bg-slate-50/70 p-3">
          {loading ? (
            <div className="flex h-[220px] items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Loading open slots...
            </div>
          ) : error ? (
            <div className="flex h-[220px] items-center justify-center text-center text-xs text-red-600">
              {error}
            </div>
          ) : slots.length === 0 ? (
            <div className="flex h-[220px] flex-col items-center justify-center gap-1.5 px-4 text-center text-xs text-slate-500">
              <Clock className="h-6 w-6 text-slate-300" />
              <p className="font-medium text-slate-700">No slots available</p>
              <p>
                Doctor has no remaining open clinic hours on{" "}
                {formatDisplayDate(selectedDate)}. Try another weekday.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {slots.map((slot) => {
                const isSelected = selectedTime === slot.startTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => onTimeChange(slot.startTime)}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer",
                      !slot.available
                        ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                        : isSelected
                          ? "border-primary bg-primary text-white shadow-xs"
                          : "border-border bg-white text-slate-800 hover:border-teal-400 hover:bg-teal-50"
                    )}
                  >
                    {slot.startTime}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
