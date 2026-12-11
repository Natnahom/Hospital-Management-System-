"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarPlus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QueueTable } from "@/modules/appointments/components/QueueTable";
import type {
  AppointmentRecord,
  DoctorSummary,
} from "@/modules/appointments/types";

export function ReceptionistScheduleClient({
  initialAppointments,
  doctors,
}: {
  initialAppointments: AppointmentRecord[];
  doctors: DoctorSummary[];
}) {
  const [appointments, setAppointments] = React.useState(initialAppointments);
  const [dateFilter, setDateFilter] = React.useState("");
  const [doctorFilter, setDoctorFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const refresh = React.useCallback(async () => {
    const res = await fetch("/api/appointments");
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments);
    }
  }, []);

  const filtered = React.useMemo(() => {
    return appointments.filter((appt) => {
      if (dateFilter && appt.appointmentDate !== dateFilter) return false;
      if (doctorFilter !== "all" && appt.doctorId !== doctorFilter) return false;
      if (statusFilter !== "ALL" && appt.status !== statusFilter) return false;
      return true;
    });
  }, [appointments, dateFilter, doctorFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Clinic Master Schedule & Check-In Desk
          </h1>
          <p className="text-sm text-slate-500">
            Check in arriving patients, reschedule slots, or manage walk-in
            bookings.
          </p>
        </div>
        <Button asChild>
          <Link href="/receptionist/book">
            <CalendarPlus className="h-4 w-4" />
            New Walk-In / Phone Booking
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-white p-4 sm:grid-cols-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 sm:col-span-4">
          <Filter className="h-3.5 w-3.5" />
          Filter Clinic Schedule
        </div>

        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />

        <Select value={doctorFilter} onValueChange={setDoctorFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All Doctors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Doctors</SelectItem>
            {doctors.map((doc) => (
              <SelectItem key={doc.id} value={doc.id}>
                {doc.name} ({doc.departmentName})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="CONFIRMED">Confirmed</SelectItem>
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
            <SelectItem value="NO_SHOW">No Show</SelectItem>
          </SelectContent>
        </Select>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setDateFilter("");
            setDoctorFilter("all");
            setStatusFilter("ALL");
          }}
        >
          Reset Filters
        </Button>
      </div>

      <QueueTable
        appointments={filtered}
        viewerRole="receptionist"
        onRefresh={refresh}
        emptyMessage="No clinic appointments match your filter criteria."
      />
    </div>
  );
}
