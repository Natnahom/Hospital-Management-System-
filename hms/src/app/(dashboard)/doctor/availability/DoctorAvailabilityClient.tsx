"use client";

import * as React from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { DAY_OF_WEEK_LABELS } from "@/lib/utils";
import type { DoctorAvailabilityRecord } from "@/modules/appointments/types";

interface DayScheduleRow {
  dayOfWeek: number;
  isActive: boolean;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
}

function buildWeekState(
  existing: DoctorAvailabilityRecord[]
): DayScheduleRow[] {
  return DAY_OF_WEEK_LABELS.map((_, idx) => {
    const match = existing.find((item) => item.dayOfWeek === idx);
    if (match) {
      return {
        dayOfWeek: idx,
        isActive: match.isActive,
        startTime: match.startTime,
        endTime: match.endTime,
        slotDurationMinutes: match.slotDurationMinutes,
      };
    }
    return {
      dayOfWeek: idx,
      isActive: idx >= 1 && idx <= 5,
      startTime: "09:00",
      endTime: "17:00",
      slotDurationMinutes: 30,
    };
  });
}

function computeSlotCount(row: DayScheduleRow): number {
  if (!row.isActive || row.startTime >= row.endTime) return 0;
  const [sh, sm] = row.startTime.split(":").map(Number);
  const [eh, em] = row.endTime.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return Math.max(0, Math.floor(diff / row.slotDurationMinutes));
}

export function DoctorAvailabilityClient({
  doctorId,
  initialSchedule,
}: {
  doctorId: string;
  initialSchedule: DoctorAvailabilityRecord[];
}) {
  const { toast } = useToast();
  const [rows, setRows] = React.useState<DayScheduleRow[]>(() =>
    buildWeekState(initialSchedule)
  );
  const [saving, setSaving] = React.useState(false);

  function updateRow(dayOfWeek: number, patch: Partial<DayScheduleRow>) {
    setRows((prev) =>
      prev.map((row) =>
        row.dayOfWeek === dayOfWeek ? { ...row, ...patch } : row
      )
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    for (const row of rows) {
      if (row.isActive && row.startTime >= row.endTime) {
        toast({
          title: "Invalid time window",
          description: `${DAY_OF_WEEK_LABELS[row.dayOfWeek]} end time must be after start time.`,
          variant: "error",
        });
        return;
      }
    }

    setSaving(true);
    try {
      const res = await fetch("/api/doctors/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId,
          schedule: rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update availability");
      }

      toast({
        title: "Schedule saved",
        description: "Weekly availability and slot durations updated.",
        variant: "success",
      });
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Could not save",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Weekly Availability & Slot Duration
        </h1>
        <p className="text-sm text-slate-500">
          Configure your clinic hours and appointment interval per weekday.
          Changes immediately update patient slot generation.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Clinic Hours by Day</CardTitle>
          <CardDescription>
            Toggle active days and customize start/end times and slot length.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-3">
            {rows.map((row) => {
              const slotCount = computeSlotCount(row);
              return (
                <div
                  key={row.dayOfWeek}
                  className="grid grid-cols-1 items-center gap-3 rounded-xl border border-border bg-slate-50/60 p-3.5 sm:grid-cols-12"
                >
                  <label className="flex cursor-pointer items-center gap-2.5 sm:col-span-3">
                    <input
                      type="checkbox"
                      checked={row.isActive}
                      onChange={(e) =>
                        updateRow(row.dayOfWeek, { isActive: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-ring"
                    />
                    <span className="text-sm font-semibold text-slate-800">
                      {DAY_OF_WEEK_LABELS[row.dayOfWeek]}
                    </span>
                  </label>

                  <div className="flex items-center gap-2 sm:col-span-4">
                    <Input
                      type="time"
                      value={row.startTime}
                      disabled={!row.isActive}
                      onChange={(e) =>
                        updateRow(row.dayOfWeek, { startTime: e.target.value })
                      }
                      className="h-8 text-xs"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <Input
                      type="time"
                      value={row.endTime}
                      disabled={!row.isActive}
                      onChange={(e) =>
                        updateRow(row.dayOfWeek, { endTime: e.target.value })
                      }
                      className="h-8 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <Select
                      value={String(row.slotDurationMinutes)}
                      disabled={!row.isActive}
                      onValueChange={(val) =>
                        updateRow(row.dayOfWeek, {
                          slotDurationMinutes: Number(val),
                        })
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15">15 min slots</SelectItem>
                        <SelectItem value="20">20 min slots</SelectItem>
                        <SelectItem value="30">30 min slots</SelectItem>
                        <SelectItem value="45">45 min slots</SelectItem>
                        <SelectItem value="60">60 min slots</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="text-right text-xs text-slate-500 sm:col-span-2">
                    {row.isActive ? (
                      <span className="font-medium text-teal-700">
                        {slotCount} slots/day
                      </span>
                    ) : (
                      <span>Day Off</span>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end pt-3">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Weekly Schedule
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
