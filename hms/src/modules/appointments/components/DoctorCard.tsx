"use client";

import { CalendarClock, MapPin, Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DAY_OF_WEEK_LABELS, formatCurrency } from "@/lib/utils";
import type { DoctorSummary } from "@/modules/appointments/types";

interface DoctorCardProps {
  doctor: DoctorSummary;
  onBook?: (doctor: DoctorSummary) => void;
  actionLabel?: string;
}

export function DoctorCard({
  doctor,
  onBook,
  actionLabel = "Book Appointment",
}: DoctorCardProps) {
  const activeDays = Array.from(
    new Set(
      doctor.availability
        .filter((a) => a.isActive)
        .map((a) => DAY_OF_WEEK_LABELS[a.dayOfWeek]?.slice(0, 3))
        .filter(Boolean)
    )
  );

  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Badge variant="info" className="mb-2">
              {doctor.departmentName}
            </Badge>
            <CardTitle className="text-lg text-slate-900">
              {doctor.name}
            </CardTitle>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-teal-700">
              <Stethoscope className="h-3.5 w-3.5" />
              {doctor.specialization}
            </p>
          </div>
          <div className="rounded-lg bg-teal-50 px-2.5 py-1.5 text-right">
            <p className="text-[11px] font-medium uppercase text-teal-700">
              Fee
            </p>
            <p className="text-sm font-bold text-teal-900">
              {formatCurrency(doctor.consultationFee)}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 text-sm text-slate-600">
        {doctor.bio && (
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">
            {doctor.bio}
          </p>
        )}

        <div className="flex flex-col gap-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span>{doctor.consultationRoom}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {activeDays.length > 0
                ? `Available: ${activeDays.join(", ")}`
                : "Schedule not configured"}
            </span>
          </div>
        </div>
      </CardContent>

      {onBook && (
        <CardFooter className="pt-2">
          <Button
            type="button"
            className="w-full"
            onClick={() => onBook(doctor)}
          >
            {actionLabel}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
