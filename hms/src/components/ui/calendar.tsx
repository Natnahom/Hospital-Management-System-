"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface CalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (dateStr: string) => void;
  minDate?: string; // YYYY-MM-DD
  activeDaysOfWeek?: number[];
  className?: string;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toDateStr(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function Calendar({
  selectedDate,
  onSelectDate,
  minDate,
  activeDaysOfWeek,
  className,
}: CalendarProps) {
  const initialDate = React.useMemo(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    if (y && m) return new Date(y, m - 1, 1);
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [selectedDate]);

  const [viewMonth, setViewMonth] = React.useState<Date>(initialDate);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const monthLabel = viewMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-white p-3.5 shadow-xs",
        className
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setViewMonth(new Date(year, month - 1, 1))}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-semibold text-slate-800">{monthLabel}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setViewMonth(new Date(year, month + 1, 1))}
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-1 text-[11px] font-semibold uppercase text-slate-400"
          >
            {wd}
          </div>
        ))}
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-8" />;
          }
          const dateStr = toDateStr(year, month, day);
          const dayOfWeek = new Date(year, month, day).getDay();
          const isBeforeMin = Boolean(minDate && dateStr < minDate);
          const isScheduleClosed = Boolean(
            activeDaysOfWeek && !activeDaysOfWeek.includes(dayOfWeek)
          );
          const disabled = isBeforeMin;
          const isSelected = dateStr === selectedDate;

          return (
            <button
              key={dateStr}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(dateStr)}
              className={cn(
                "flex h-8 w-full items-center justify-center rounded-md text-xs font-medium transition-colors cursor-pointer",
                isSelected
                  ? "bg-primary text-white shadow-xs"
                  : disabled
                    ? "cursor-not-allowed text-slate-300"
                    : isScheduleClosed
                      ? "text-slate-400 hover:bg-slate-100"
                      : "text-slate-800 hover:bg-teal-50 hover:text-teal-800"
              )}
              title={
                isScheduleClosed && !disabled
                  ? "Doctor has no scheduled clinic hours on this weekday"
                  : dateStr
              }
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
